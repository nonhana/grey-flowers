import type { ArticleAdmin, ArticleSaveInput, ArticleSnapshot } from '@grey-flowers/contracts';
import { debounce } from 'es-toolkit';
import { del, get as idbGet, set as idbSet } from 'idb-keyval';
import { useEffect, useMemo } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand/vanilla';
import { createStore } from 'zustand/vanilla';

import { apiClient, isApiNetworkError, isApiRequestError } from '@/app/api/index';
import {
  invalidateArticlesAfterContentSave,
  invalidateArticlesAfterMutation,
} from '@/app/server-state/modules/articles';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { toast, toastError } from '@/lib/toast';

export interface ArticleDraft {
  alt: string;
  category: string | null;
  categoryId: number | null;
  content: string;
  cover: string;
  coverAssetId: number | null;
  description: string | null;
  tags: Array<string>;
  title: string;
}

export type SavePhase = 'conflict' | 'idle' | 'offline' | 'saved' | 'saving';

export interface RestoreCandidate {
  draft: ArticleDraft;
  savedAt: number;
}

export interface ConflictState {
  /** 是否已在服务端快照旧版本（保留我的未再遇到争用则 true） */
  resolution: 'keep-mine' | 'take-server' | null;
  server: ArticleAdmin;
}

export interface ArticleEditorState {
  article: ArticleAdmin | null;
  articleId: number | null;
  conflict: ConflictState | null;
  dirty: boolean;
  draft: ArticleDraft | null;
  lastError: string | null;
  loadError: string | null;
  loading: boolean;
  phase: SavePhase;
  restoreCandidate: RestoreCandidate | null;
  revision: number;
  versions: Array<ArticleSnapshot> | null;
}

export interface ArticleEditorActions {
  activate: () => void;
  applyRestored: (candidate: RestoreCandidate) => void;
  discardRestored: () => Promise<void>;
  dispose: () => void;
  flushNow: () => Promise<boolean>;
  loadVersions: () => Promise<void>;
  publish: () => Promise<ArticleAdmin | null>;
  reload: () => Promise<void>;
  removeArticle: () => Promise<boolean>;
  requestPreview: () => Promise<string | null>;
  resolveConflict: (mode: 'keep-mine' | 'take-server') => Promise<void>;
  restoreVersion: (snapshot: ArticleSnapshot) => Promise<void>;
  /** 冲突时服务端详情拉取失败后的人工重试：重新拉取并进入解析对话框 */
  retryConflict: () => Promise<void>;
  setOnCreated: (handler: CreateArticleEditorOptions['onCreated']) => void;
  sync: (value: ArticleAdmin) => void;
  unpublish: () => Promise<ArticleAdmin | null>;
  updateDraft: (patch: Partial<ArticleDraft>) => void;
}

export interface CreateArticleEditorOptions {
  /** 懒创建（/articles/new → POST /articles）落地后回调，外部可用于 router.replace 无缝切 URL */
  onCreated?: (article: ArticleAdmin) => void;
}

type ArticleEditorStore = StoreApi<ArticleEditorState & ArticleEditorActions>;

const AUTOSAVE_DELAY_MS = 1000;
const LAZY_CREATE_DELAY_MS = 800;
const UNTITLED_FALLBACK = '无题草稿';
const HAS_WORD_CHAR_RE = /[\p{L}\p{N}]/u;

const draftKey = (articleId: number) => `gf.article-draft.${articleId}`;

export const emptyArticleDraft = (): ArticleDraft => ({
  alt: '',
  category: null,
  categoryId: null,
  content: '',
  cover: '',
  coverAssetId: null,
  description: null,
  tags: [],
  title: '',
});

const hasMeaningfulDraft = (draft: ArticleDraft): boolean =>
  draft.title.trim().length > 0 ||
  draft.content.trim().length > 0 ||
  (draft.description?.trim().length ?? 0) > 0 ||
  draft.cover.trim().length > 0 ||
  draft.tags.length > 0 ||
  draft.categoryId !== null;

export const toDraft = (article: ArticleAdmin): ArticleDraft => ({
  alt: article.alt,
  category: article.category,
  categoryId: article.categoryId,
  content: article.content,
  cover: article.cover,
  coverAssetId: article.coverAssetId,
  description: article.description,
  tags: article.tags,
  title: article.title,
});

interface SavePayloadOverrides {
  content?: string;
  createSnapshot?: boolean;
  description?: string;
  expectedRevision: number;
  preserveServerSnapshot?: boolean;
  title?: string;
}

/** save payload 单点组装（persist / resolveConflict(keep-mine) / restoreVersion 三处共用） */
const buildSavePayload = (
  draft: ArticleDraft,
  overrides: SavePayloadOverrides,
): ArticleSaveInput => {
  const rawTitle = overrides.title ?? draft.title;
  const payload: ArticleSaveInput = {
    alt: draft.alt,
    categoryId: draft.categoryId,
    content: overrides.content ?? draft.content,
    cover: draft.cover,
    coverAssetId: draft.coverAssetId,
    description: overrides.description ?? draft.description ?? undefined,
    expectedRevision: overrides.expectedRevision,
    tags: draft.tags,
    title: rawTitle.trim() || UNTITLED_FALLBACK,
  };

  if (overrides.createSnapshot !== undefined) payload.createSnapshot = overrides.createSnapshot;
  if (overrides.preserveServerSnapshot !== undefined) {
    payload.preserveServerSnapshot = overrides.preserveServerSnapshot;
  }

  return payload;
};

export const createArticleEditorStore = (
  initialArticleId: number | null,
  options?: CreateArticleEditorOptions,
): ArticleEditorStore => {
  let currentId: number | null = initialArticleId;
  let disposed = false;
  let onCreatedHandler = options?.onCreated;
  let savingPromise: Promise<void> | null = null;
  let pendingAgain = false;
  const isDisposed = () => disposed;
  const hasPendingAgain = () => pendingAgain;
  // 防抖句柄前置声明：saveOnce 的冲突分支与 dispose 要 cancel 排队保存
  let scheduleSave: { (): void; cancel: () => void } | null = null;
  let scheduleLazyCreate: { (): void; cancel: () => void } | null = null;

  const activate = () => {
    disposed = false;
  };

  const dispose = () => {
    disposed = true;
    scheduleSave?.cancel();
    scheduleLazyCreate?.cancel();
  };

  const setOnCreated = (handler: CreateArticleEditorOptions['onCreated']) => {
    onCreatedHandler = handler;
  };

  const store = createStore<ArticleEditorState & ArticleEditorActions>()((set, get) => {
    const sync = (value: ArticleAdmin) => {
      currentId = value.id;
      set({
        article: value,
        articleId: value.id,
        conflict: null,
        dirty: false,
        draft: toDraft(value),
        lastError: null,
        revision: value.revision,
      });
    };

    /** 懒创建单飞落盘：仅当尚无服务端 ID 且草稿有实质内容时发 POST /articles */
    const createOnce = async (): Promise<boolean> => {
      const current = get().draft;
      if (isDisposed() || currentId !== null || current === null || !hasMeaningfulDraft(current)) {
        return false;
      }

      set({ phase: 'saving' });
      try {
        const trimmedTitle = current.title.trim();
        const title = trimmedTitle || UNTITLED_FALLBACK;
        const fallbackSlug =
          !trimmedTitle || !HAS_WORD_CHAR_RE.test(trimmedTitle) ? `draft-${Date.now()}` : undefined;

        const trimmedDescription = current.description?.trim();
        const created = await apiClient.articles.create({
          alt: current.alt || undefined,
          categoryId: current.categoryId,
          content: current.content,
          cover: current.cover || undefined,
          coverAssetId: current.coverAssetId,
          description:
            trimmedDescription && trimmedDescription.length > 0 ? trimmedDescription : undefined,
          slug: fallbackSlug,
          tags: current.tags,
          title,
        });

        currentId = created.id;
        const editedInFlight = get().draft !== current;
        set({
          article: created,
          articleId: created.id,
          dirty: editedInFlight,
          lastError: null,
          phase: editedInFlight ? 'idle' : 'saved',
          revision: created.revision,
        });
        await invalidateArticlesAfterMutation();
        if (!isDisposed()) {
          onCreatedHandler?.(created);
        }
        return true;
      } catch (error) {
        if (isApiNetworkError(error)) {
          set({ lastError: null, phase: 'offline' });
        } else {
          set({
            lastError: isApiRequestError(error) ? error.message : '创建草稿失败，请重试',
            phase: 'idle',
          });
        }
        return false;
      }
    };

    /** 单次落盘：成功 true；冲突/离线/服务端报错 false，不抛 */
    const saveOnce = async (): Promise<boolean> => {
      if (currentId === null) return createOnce();

      const targetId = currentId;
      const current = get().draft;
      if (current === null) return false;

      set({ phase: 'saving' });
      try {
        const result = await apiClient.articles.save(
          targetId,
          buildSavePayload(current, { expectedRevision: get().revision }),
        );
        set({
          article: result,
          // 请求在途期间又改了稿（draft 换了引用）就仍是脏的
          dirty: get().draft !== current,
          lastError: null,
          phase: 'saved',
          revision: result.revision,
        });
        await del(draftKey(targetId)).catch(() => undefined);
        await invalidateArticlesAfterContentSave();
        return true;
      } catch (error) {
        if (isApiRequestError(error, 'ARTICLE_STALE')) {
          scheduleSave?.cancel();
          set({ lastError: null, phase: 'conflict' });
          try {
            const server = await apiClient.articles.detail(targetId);
            set({ conflict: { resolution: null, server } });
          } catch {
            set({
              conflict: null,
              lastError: '无法加载服务端版本，请重试',
            });
          }
        } else if (isApiNetworkError(error)) {
          set({ lastError: null, phase: 'offline' });
        } else {
          set({
            lastError: isApiRequestError(error) ? error.message : '保存失败，请重试',
            phase: 'idle',
          });
        }
        const latest = get().draft ?? current;
        await idbSet(draftKey(targetId), {
          draft: latest,
          savedAt: Date.now(),
        } satisfies RestoreCandidate).catch(() => undefined);
        return false;
      }
    };

    /** 串行落盘直到队列真的排空：在途期间改动记在 pendingAgain，创建完成后若期间继续输入自动衔接 PATCH */
    const drainSaves = async (): Promise<void> => {
      pendingAgain = false;
      const saved = await saveOnce();
      if (saved && (hasPendingAgain() || get().dirty)) await drainSaves();
    };

    const persist = (): Promise<void> => {
      const current = get().draft;
      if (current === null) return Promise.resolve();
      if (currentId === null && !hasMeaningfulDraft(current)) return Promise.resolve();

      if (savingPromise) {
        pendingAgain = true;
        return savingPromise;
      }

      savingPromise = drainSaves().finally(() => {
        savingPromise = null;
        pendingAgain = false;
      });
      return savingPromise;
    };

    scheduleSave = debounce(() => void persist(), AUTOSAVE_DELAY_MS);
    scheduleLazyCreate = debounce(() => void persist(), LAZY_CREATE_DELAY_MS);

    const reload = async () => {
      if (currentId === null) {
        set({ loading: false });
        return;
      }
      const targetId = currentId;
      set({ loadError: null, loading: true });
      try {
        const loaded = await apiClient.articles.detail(targetId);
        set({
          article: loaded,
          articleId: loaded.id,
          conflict: null,
          dirty: false,
          draft: toDraft(loaded),
          lastError: null,
          phase: 'saved',
          revision: loaded.revision,
        });

        const stored = await idbGet<RestoreCandidate>(draftKey(targetId));
        const sameAsLoaded =
          stored !== undefined && JSON.stringify(stored.draft) === JSON.stringify(toDraft(loaded));
        if (stored && !sameAsLoaded) {
          set({ restoreCandidate: stored });
        } else {
          set({ restoreCandidate: null });
        }
      } catch (error) {
        set({
          loadError: isApiNetworkError(error) ? '无法连接服务，请稍后重试' : '文章加载失败',
        });
      } finally {
        set({ loading: false });
      }
    };

    const updateDraft = (patch: Partial<ArticleDraft>) => {
      const current = get().draft;
      if (!current) return;
      const next = { ...current, ...patch };
      const phase = get().phase;

      if (currentId === null) {
        const meaningful = hasMeaningfulDraft(next);
        set({
          dirty: meaningful,
          draft: next,
          phase: phase === 'saved' || phase === 'idle' ? 'idle' : phase,
        });
        if (meaningful) {
          scheduleLazyCreate?.();
        } else {
          scheduleLazyCreate?.cancel();
        }
        return;
      }

      set({
        dirty: true,
        draft: next,
        phase: phase === 'saved' || phase === 'idle' ? 'idle' : phase,
      });
      scheduleSave?.();
    };

    const flushNow = async (): Promise<boolean> => {
      const current = get().draft;
      if (current === null) return false;

      scheduleSave?.cancel();
      scheduleLazyCreate?.cancel();

      if (currentId === null && !hasMeaningfulDraft(current)) {
        return false;
      }

      if (
        get().dirty ||
        savingPromise !== null ||
        (currentId === null && hasMeaningfulDraft(current))
      ) {
        await persist();
      }
      return get().phase === 'saved' && !get().dirty;
    };

    const applyRestored = (candidate: RestoreCandidate) => {
      set({ dirty: true, draft: candidate.draft, restoreCandidate: null });
      if (currentId !== null) {
        void del(draftKey(currentId)).catch(() => undefined);
      }
      scheduleSave?.();
    };

    const discardRestored = async () => {
      if (currentId === null) return;
      set({ restoreCandidate: null });
      await del(draftKey(currentId)).catch(() => undefined);
    };

    const resolveConflict = async (mode: 'keep-mine' | 'take-server') => {
      const current = get().draft;
      const conflictState = get().conflict;
      if (!current || currentId === null || !conflictState) return;
      const targetId = currentId;

      if (mode === 'keep-mine') {
        try {
          const result = await apiClient.articles.save(
            targetId,
            buildSavePayload(current, {
              expectedRevision: conflictState.server.revision,
              preserveServerSnapshot: true,
            }),
          );
          sync(result);
          set({ conflict: null, phase: 'saved' });
          await del(draftKey(targetId)).catch(() => undefined);
          await invalidateArticlesAfterContentSave();
        } catch (error) {
          if (isApiRequestError(error, 'ARTICLE_STALE')) {
            try {
              const server = await apiClient.articles.detail(targetId);
              set({
                conflict: { resolution: null, server },
                lastError: '服务端在决定期间又发生了变化，请再次选择',
              });
            } catch {
              // 保持冲突态
            }
          } else if (isApiNetworkError(error)) {
            set({ phase: 'offline' });
            await idbSet(draftKey(targetId), {
              draft: current,
              savedAt: Date.now(),
            }).catch(() => undefined);
          } else {
            set({ lastError: '覆盖失败，请重试' });
          }
        }
      } else {
        sync(conflictState.server);
        set({ conflict: null, phase: 'saved' });
        await del(draftKey(targetId)).catch(() => undefined);
      }
    };

    const retryConflict = async () => {
      if (currentId === null) return;
      set({ lastError: null, phase: 'conflict' });
      try {
        const server = await apiClient.articles.detail(currentId);
        set({ conflict: { resolution: null, server } });
      } catch (error) {
        set({
          conflict: null,
          lastError: isApiNetworkError(error)
            ? '无法连接服务，请稍后重试'
            : '无法加载服务端版本，请重试',
        });
      }
    };

    const loadVersions = async () => {
      if (currentId === null) return;
      try {
        const data = await apiClient.articles.snapshots(currentId);
        set({ versions: data.items });
      } catch {
        toast.error('版本列表加载失败');
      }
    };

    const restoreVersion = async (snapshot: ArticleSnapshot) => {
      if (currentId === null || get().draft === null) return;

      const saved = await flushNow();
      if (!saved) return;

      const current = get().draft;
      if (!current) return;

      try {
        const result = await apiClient.articles.save(
          currentId,
          buildSavePayload(current, {
            content: snapshot.content,
            createSnapshot: true,
            description: snapshot.description ?? undefined,
            expectedRevision: get().revision,
            title: snapshot.title,
          }),
        );
        sync(result);
        set({ phase: 'saved' });
        await invalidateArticlesAfterContentSave();
        await loadVersions();
      } catch (error) {
        toastError(error);
      }
    };

    const transitionLifecycle = async (
      action: 'publish' | 'unpublish',
    ): Promise<ArticleAdmin | null> => {
      const saved = await flushNow();
      if (!saved || currentId === null) return null;

      const current = get().draft;
      try {
        const result =
          action === 'publish'
            ? await apiClient.articles.publish(currentId)
            : await apiClient.articles.unpublish(currentId);
        if (current !== null && get().draft !== current) {
          set({ article: result, phase: 'idle', revision: result.revision });
        } else {
          sync(result);
          set({ phase: 'saved' });
        }
        await loadVersions();
        await invalidateArticlesAfterMutation();
        toast.success(action === 'publish' ? '文章已发布' : '文章已下架');
        return result;
      } catch (error) {
        toastError(error);
        return null;
      }
    };

    const publish = () => transitionLifecycle('publish');

    const unpublish = () => transitionLifecycle('unpublish');

    const removeArticle = async (): Promise<boolean> => {
      if (currentId === null) return false;
      try {
        await apiClient.articles.remove(currentId);
        set({ article: null });
        await invalidateArticlesAfterMutation();
        markAssetsStale();
        toast.success('文章已删除');
        return true;
      } catch (error) {
        toastError(error);
        return false;
      }
    };

    const requestPreview = async (): Promise<string | null> => {
      const saved = await flushNow();
      if (!saved || currentId === null) return null;

      const current = get().article;
      if (!current) return null;

      try {
        const { token } = await apiClient.articles.requestPreviewToken(currentId);
        const mainOrigin =
          (import.meta.env.VITE_MAIN_ORIGIN as string | undefined) ?? 'http://localhost:2410';
        return `${mainOrigin}${current.to}?preview=${encodeURIComponent(token)}`;
      } catch (error) {
        toastError(error);
        return null;
      }
    };

    return {
      article: null,
      articleId: initialArticleId,
      conflict: null,
      dirty: false,
      draft: initialArticleId === null ? emptyArticleDraft() : null,
      lastError: null,
      loadError: null,
      loading: initialArticleId !== null,
      phase: 'idle',
      restoreCandidate: null,
      revision: 0,
      versions: null,
      activate,
      applyRestored,
      discardRestored,
      dispose,
      flushNow,
      loadVersions,
      publish,
      reload,
      removeArticle,
      requestPreview,
      resolveConflict,
      restoreVersion,
      retryConflict,
      setOnCreated,
      sync,
      unpublish,
      updateDraft,
    };
  });

  return store;
};

/** 返回形状即编辑器公开 API；跨路由复用由父路由布局保持组件不卸载，不再依赖模块级交接状态 */
export const useArticleEditor = (
  articleId: number | null,
  options?: CreateArticleEditorOptions,
) => {
  const store = useMemo(() => createArticleEditorStore(articleId), [articleId]);

  const article = useStore(store, (s) => s.article);
  const resolvedArticleId = useStore(store, (s) => s.articleId);
  const draft = useStore(store, (s) => s.draft);
  const loading = useStore(store, (s) => s.loading);
  const loadError = useStore(store, (s) => s.loadError);
  const phase = useStore(store, (s) => s.phase);
  const dirty = useStore(store, (s) => s.dirty);
  const revision = useStore(store, (s) => s.revision);
  const conflict = useStore(store, (s) => s.conflict);
  const restoreCandidate = useStore(store, (s) => s.restoreCandidate);
  const versions = useStore(store, (s) => s.versions);
  const lastError = useStore(store, (s) => s.lastError);

  const applyRestored = useStore(store, (s) => s.applyRestored);
  const discardRestored = useStore(store, (s) => s.discardRestored);
  const flushNow = useStore(store, (s) => s.flushNow);
  const loadVersions = useStore(store, (s) => s.loadVersions);
  const publish = useStore(store, (s) => s.publish);
  const removeArticle = useStore(store, (s) => s.removeArticle);
  const requestPreview = useStore(store, (s) => s.requestPreview);
  const resolveConflict = useStore(store, (s) => s.resolveConflict);
  const retryConflict = useStore(store, (s) => s.retryConflict);
  const restoreVersion = useStore(store, (s) => s.restoreVersion);
  const sync = useStore(store, (s) => s.sync);
  const unpublish = useStore(store, (s) => s.unpublish);
  const updateDraft = useStore(store, (s) => s.updateDraft);

  // 外部系统同步：保持懒创建回调始终读取外层最新闭包，不触发防抖定时器重置
  useEffect(() => {
    store.getState().setOnCreated(options?.onCreated);
  }, [options?.onCreated, store]);

  // 外部系统同步：卸载时取消未触发的防抖保存与懒创建定时器，严格模式重挂时恢复激活态
  useEffect(() => {
    store.getState().activate();
    return () => {
      store.getState().dispose();
    };
  }, [store]);

  // 外部系统同步：页面关闭/刷新前尽力落盘
  useEffect(() => {
    const onPageHide = () => {
      void store.getState().flushNow();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [store]);

  // 外部系统同步：离线恢复联网后自动续存
  useEffect(() => {
    const onOnline = () => {
      const state = store.getState();
      if (state.phase === 'offline') void state.flushNow();
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [store]);

  // 外部系统同步：进入已有文章时从服务端拉取初始版本
  useEffect(() => {
    if (articleId !== null) {
      void store.getState().reload();
    }
  }, [articleId, store]);

  return {
    article,
    articleId: resolvedArticleId,
    canPublish: article !== null && phase === 'saved' && !dirty,
    conflict,
    dirty,
    draft,
    lastError,
    loadError,
    loading,
    phase,
    restoreCandidate,
    revision,
    versions,
    applyRestored,
    discardRestored,
    flushNow,
    loadVersions,
    publish,
    removeArticle,
    requestPreview,
    resolveConflict,
    restoreVersion,
    retryConflict,
    sync,
    unpublish,
    updateDraft,
  };
};

export type Editor = ReturnType<typeof useArticleEditor>;
