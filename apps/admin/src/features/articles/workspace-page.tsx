import type { CategoryAdmin, TagAdmin } from '@grey-flowers/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet, useMatches, useNavigate, useRouter } from '@tanstack/react-router';
import type { Editor as TiptapEditor } from '@tiptap/core';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ListTree,
  Loader2,
  PanelRight,
  WifiOff,
} from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { articlesListOptions } from '@/app/server-state/modules/articles';
import {
  taxonomyCategoriesOptions,
  taxonomyTagsOptions,
} from '@/app/server-state/modules/taxonomy';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import type { Editor } from '@/store/article-editor';
import { useArticleEditor } from '@/store/article-editor';
import type { TocHeading } from '@/ui/editor/toc';
import { Button, buttonClass, IconButton } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { Menu } from '@/ui/primitives/menu';
import { Segmented } from '@/ui/primitives/segmented';
import type { BadgeProps } from '@/ui/primitives/surface';
import { AlertBanner, Badge, Bone, StateBlock } from '@/ui/primitives/surface';
import { Hint } from '@/ui/primitives/tooltip';

import { AppearancePopover, useEditorAppearance } from './editor/appearance-popover';
import { AttributesDrawer } from './editor/attributes-drawer';
import { SourcePane } from './editor/source-pane';
import { TiptapPane } from './editor/tiptap-pane';
import { TocSidebar } from './editor/toc-sidebar';

type EditorMode = 'source' | 'visual';

interface RecentArticle {
  id: number;
  title: string;
}

const MODE_OPTIONS = [
  { label: '可视化', value: 'visual' as const },
  { label: '源码', value: 'source' as const },
];

const saveStatus = (
  editor: Editor,
): { icon?: ReactNode; label: string; tone: NonNullable<BadgeProps['tone']> } => {
  switch (editor.phase) {
    case 'saving':
      return {
        icon: <Loader2 aria-hidden className="size-3.5 spin-loop" />,
        label: '保存中',
        tone: 'neutral',
      };
    case 'saved':
      return {
        label: editor.article ? `已保存 · rev ${String(editor.revision)}` : '空白稿纸',
        tone: editor.article ? 'accent' : 'neutral',
      };
    case 'conflict':
      return {
        icon: <AlertTriangle aria-hidden className="size-3.5" />,
        label: '有冲突',
        tone: 'warn',
      };
    case 'offline':
      return {
        icon: <WifiOff aria-hidden className="size-3.5" />,
        label: '离线 · 暂存本机',
        tone: 'local',
      };
    case 'idle':
      return {
        label: editor.article === null && !editor.dirty ? '新草稿' : '未保存',
        tone: editor.article === null && !editor.dirty ? 'neutral' : 'local',
      };
    default:
      return editor.phase satisfies never;
  }
};

const TitleSwitcher = ({
  articleId,
  recent,
  title,
}: {
  articleId: number | null;
  recent: Array<RecentArticle>;
  title: string;
}) => {
  const navigate = useNavigate();
  const others = recent.filter((item) => item.id !== articleId);
  const displayTitle = title.trim() || '无题草稿';

  if (others.length === 0) {
    return <span className="truncate text-label font-semibold text-ink">{displayTitle}</span>;
  }

  return (
    <Menu.Root>
      <Menu.Trigger
        render={
          <button
            className="
              flex min-w-0 press items-center gap-1 rounded-pill px-2.5 py-1.5 text-label
              font-semibold text-ink transition-colors duration-feedback ease-out-soft
              mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
            "
            type="button"
          >
            <span className="truncate">{displayTitle}</span>
            <ChevronDown aria-hidden className="size-3.5 shrink-0 text-ink-subtle" />
          </button>
        }
      />
      <Menu.Content align="start" className="max-h-80 w-72 overflow-y-auto">
        <Menu.GroupLabel>最近文章</Menu.GroupLabel>
        {others.map((item) => (
          <Menu.Item
            key={item.id}
            onClick={() => {
              void navigate({
                params: { articleId: String(item.id) },
                to: '/articles/$articleId',
              });
            }}
          >
            <span className="truncate">{item.title || '无题草稿'}</span>
          </Menu.Item>
        ))}
      </Menu.Content>
    </Menu.Root>
  );
};

const ConflictDialog = ({ editor, revision }: { editor: Editor; revision: number | null }) => (
  <AppDialog
    dismissable={false}
    footer={
      revision === null ? (
        <Button onClick={() => void editor.retryConflict()} tone="primary">
          重试加载
        </Button>
      ) : (
        <>
          <Button onClick={() => void editor.resolveConflict('take-server')} tone="outline">
            采用服务端
          </Button>
          <Button onClick={() => void editor.resolveConflict('keep-mine')} tone="primary">
            保留我的
          </Button>
        </>
      )
    }
    hideClose
    onOpenChange={() => undefined}
    open
    size="confirm"
    title="内容冲突"
  >
    {revision === null ? (
      <div className="grid gap-2">
        <p className="text-body text-ink-secondary">
          这篇文章在另一个窗口被改过，但服务端版本暂时拉取失败
        </p>
        {editor.lastError ? (
          <p className="text-caption text-ink-muted">{editor.lastError}</p>
        ) : null}
      </div>
    ) : (
      <div className="grid gap-4">
        <p className="text-body text-ink-secondary">
          这篇文章在另一个窗口被改过，服务端已更新到 rev {revision}，选一份留下：
        </p>
        <ul className="m-0 grid list-none gap-2 p-0 text-label text-ink-muted">
          <li className="rounded-control border border-line bg-surface-subtle p-3">
            <strong className="font-semibold text-ink">保留我的</strong>
            ：用当前内容覆盖服务端，并先为服务端那一版留一份快照
          </li>
          <li className="rounded-control border border-line bg-surface-subtle p-3">
            <strong className="font-semibold text-ink">采用服务端</strong>
            ：放弃本地修改，载入服务端最新版本
          </li>
        </ul>
      </div>
    )}
  </AppDialog>
);

const WorkspaceSkeleton = () => (
  <div className="flex h-full min-h-0 flex-col bg-ground">
    <div className="flex h-13 shrink-0 items-center justify-between border-b border-line-subtle px-4">
      <div className="flex items-center gap-3">
        <Bone className="size-8 rounded-pill" />
        <Bone className="h-5 w-40" />
      </div>
      <div className="flex items-center gap-2">
        <Bone className="h-6 w-20 rounded-pill" />
        <Bone className="h-8 w-28 rounded-pill" />
      </div>
    </div>
    <div className="min-h-0 flex-1 overflow-hidden px-4 py-8">
      <div className="mx-auto grid max-w-3xl gap-5 rounded-panel bg-surface p-8 shadow-ambient">
        <Bone className="h-9 w-2/3" />
        <Bone className="h-5 w-4/5" />
        <div className="my-2 h-px bg-line-subtle" />
        <Bone className="h-5 w-full" />
        <Bone className="h-5 w-11/12" />
        <Bone className="h-5 w-4/5" />
      </div>
    </div>
  </div>
);

const WorkspaceView = ({
  initialArticleId,
  onCreated,
}: {
  initialArticleId: number | null;
  onCreated?: (articleId: number) => void;
}) => {
  const editor = useArticleEditor(initialArticleId, {
    onCreated: onCreated ? (created) => onCreated(created.id) : undefined,
  });
  const appearance = useEditorAppearance();

  const [mode, setMode] = useState<EditorMode>('visual');
  const [tocOpen, setTocOpen] = useState(() => window.matchMedia('(min-width: 1280px)').matches);
  const [attributesOpen, setAttributesOpen] = useState(false);
  const [headings, setHeadings] = useState<Array<TocHeading>>([]);

  const tiptapEditorRef = useRef<TiptapEditor | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const recentQuery = useQuery(articlesListOptions({ page: 1, pageSize: 20, status: 'all' }));
  const categoriesQuery = useQuery(taxonomyCategoriesOptions());
  const tagsQuery = useQuery(taxonomyTagsOptions(false));

  const recent: Array<RecentArticle> = (recentQuery.data?.items ?? []).map((item) => ({
    id: item.id,
    title: item.title,
  }));
  const options: { categories: Array<CategoryAdmin>; tags: Array<TagAdmin> } | null =
    categoriesQuery.data && tagsQuery.data
      ? {
          categories: categoriesQuery.data.items,
          tags: tagsQuery.data.items,
        }
      : null;

  if (editor.loading) {
    return <WorkspaceSkeleton />;
  }

  if (editor.loadError) {
    return (
      <div className="grid h-full place-items-center bg-ground p-6">
        <StateBlock
          action={
            <Link className={buttonClass({ tone: 'outline' })} to="/articles">
              <ArrowLeft aria-hidden className="size-4" />
              返回文章列表
            </Link>
          }
          className="w-full max-w-md"
          description={editor.loadError}
          title="无法打开这篇文章"
          tone="error"
        />
      </div>
    );
  }

  if (categoriesQuery.error || tagsQuery.error) {
    return (
      <div className="grid h-full place-items-center bg-ground p-6">
        <StateBlock
          action={
            <div className="flex items-center gap-2">
              <Button
                onClick={() => {
                  void categoriesQuery.refetch();
                  void tagsQuery.refetch();
                }}
                tone="primary"
              >
                重试
              </Button>
              <Link className={buttonClass({ tone: 'outline' })} to="/articles">
                <ArrowLeft aria-hidden className="size-4" />
                返回文章列表
              </Link>
            </div>
          }
          className="w-full max-w-md"
          description="分类或标签暂时无法读取"
          title="文章元数据加载失败"
          tone="error"
        />
      </div>
    );
  }

  if (!editor.draft || !options) {
    return <WorkspaceSkeleton />;
  }

  const status = saveStatus(editor);
  const restoreCandidate = editor.restoreCandidate;
  const showToc = tocOpen && mode === 'visual' && !appearance.prefs.focusMode;

  const paperStyle = {
    '--paper-font-size': `${appearance.prefs.fontSize}px`,
    '--paper-line-height': appearance.prefs.lineHeight,
    '--paper-width': appearance.prefs.paperWidth,
    maxWidth:
      appearance.prefs.paperWidth === '100%'
        ? '100%'
        : `calc(${appearance.prefs.paperWidth} + 5rem)`,
  } as CSSProperties;

  const handleSelectHeading = (heading: TocHeading) => {
    const instance = tiptapEditorRef.current;
    if (!instance || instance.isDestroyed) return;
    const pos = Math.min(heading.pos + 1, instance.state.doc.content.size);
    instance.chain().setTextSelection(pos).focus().run();
    const domAt = instance.view.domAtPos(pos);
    const target = domAt.node instanceof Element ? domAt.node : domAt.node.parentElement;
    target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-ground">
      {/* 极简纸上顶栏 */}
      <header
        className="
          @container relative z-20 flex min-h-13 shrink-0 items-center justify-between gap-2
          border-b border-line-subtle bg-ground px-2 pt-[env(safe-area-inset-top)] vt-workspace-bar
          @md:px-4
        "
      >
        <div className="flex min-w-0 items-center gap-1">
          <Hint label="返回文章列表" side="bottom">
            <Link
              aria-label="返回文章列表"
              className="
                grid size-9 shrink-0 press place-items-center rounded-pill text-ink-muted
                transition-colors duration-feedback ease-out-soft
                mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
              "
              to="/articles"
            >
              <ArrowLeft aria-hidden className="size-4.5" />
            </Link>
          </Hint>

          <TitleSwitcher articleId={editor.articleId} recent={recent} title={editor.draft.title} />

          {mode === 'visual' && !appearance.prefs.focusMode ? (
            <Hint label={tocOpen ? '收起大纲' : '展开大纲'} side="bottom">
              <IconButton
                className={cn(
                  `
                    hidden
                    lg:inline-flex
                  `,
                  tocOpen && 'bg-accent-wash text-accent-solid',
                )}
                label={tocOpen ? '收起大纲' : '展开大纲'}
                onClick={() => setTocOpen((open) => !open)}
                size="sm"
                tone="ghost"
              >
                <ListTree aria-hidden />
              </IconButton>
            </Hint>
          ) : null}
        </div>

        <div
          className="
            flex shrink-0 items-center gap-1.5
            md:gap-2
          "
        >
          <Badge pill tone={status.tone}>
            {status.icon}
            <span className="font-mono">{status.label}</span>
          </Badge>

          <Segmented
            aria-label="编辑模式"
            className="
              hidden
              sm:inline-flex
            "
            onChange={setMode}
            options={MODE_OPTIONS}
            size="sm"
            value={mode}
          />

          <AppearancePopover
            isDefault={appearance.isDefault}
            onReset={appearance.reset}
            onUpdate={appearance.update}
            prefs={appearance.prefs}
          />

          <Hint label={attributesOpen ? '收起文章属性' : '展开文章属性'} side="bottom">
            <IconButton
              className={cn(attributesOpen && 'bg-accent-selected text-accent-solid-hover')}
              label={attributesOpen ? '收起文章属性' : '展开文章属性'}
              onClick={() => setAttributesOpen((open) => !open)}
              size="sm"
              tone="ghost"
            >
              <PanelRight aria-hidden />
            </IconButton>
          </Hint>
        </div>
      </header>

      {/* 本地草稿恢复提示（蜜桃语义） */}
      {restoreCandidate ? (
        <AlertBanner
          action={
            <div className="flex items-center gap-1.5">
              <Button onClick={() => void editor.discardRestored()} size="sm" tone="ghost">
                放弃
              </Button>
              <Button
                onClick={() => editor.applyRestored(restoreCandidate)}
                size="sm"
                tone="primary"
              >
                恢复
              </Button>
            </div>
          }
          className="shrink-0 rounded-none border-x-0 border-t-0 px-4"
          tone="local"
        >
          本机存着一份未保存的草稿（{formatDateTime(restoreCandidate.savedAt)}）
        </AlertBanner>
      ) : null}

      {/* 三栏纸面画布：左 TOC（悬浮不挤动居中稿纸） · 中悬浮纸白稿纸 · 右侧属性抽屉 */}
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {showToc ? <TocSidebar headings={headings} onSelect={handleSelectHeading} /> : null}

        <div
          className={cn(
            `
              min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-5
              pb-[calc(5.5rem+env(safe-area-inset-bottom))]
              md:gutter-both md:p-8 md:pb-16
            `,
            appearance.prefs.paperWidth === '100%' ? showToc && 'lg:pl-63' : 'xl:px-55',
          )}
        >
          <article
            className="
              mx-auto w-full rounded-panel bg-surface px-5 py-6 shadow-ambient
              transition-[max-width] duration-move-panel ease-out-soft
              md:p-10
            "
            style={paperStyle}
          >
            {/* 内联标题（绑定 Article.title，不写入 Article.content） */}
            <textarea
              aria-label="文章标题"
              className="
                field-auto w-full resize-none bg-transparent text-headline-sm font-semibold text-ink
                outline-none
                placeholder:text-ink-subtle
                md:text-headline
              "
              onChange={(event) => editor.updateDraft({ title: event.target.value })}
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
                  event.preventDefault();
                  void editor.flushNow();
                  return;
                }
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  descriptionRef.current?.focus();
                }
              }}
              placeholder="输入文章标题…"
              rows={1}
              value={editor.draft.title}
            />

            {/* 内联简介（绑定 Article.description，不写入 Article.content） */}
            <textarea
              aria-label="文章简介"
              className="
                mt-2.5 field-auto w-full resize-none bg-transparent text-body text-ink-muted
                outline-none
                placeholder:text-ink-subtle
              "
              onChange={(event) =>
                editor.updateDraft({
                  description: event.target.value.length > 0 ? event.target.value : null,
                })
              }
              onKeyDown={(event) => {
                if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
                  event.preventDefault();
                  void editor.flushNow();
                }
              }}
              placeholder="写一句简介，展示在文章列表与主站卡片（可选）…"
              ref={descriptionRef}
              rows={1}
              value={editor.draft.description ?? ''}
            />

            {/* 手机端模式切换 */}
            <div
              className="
                mt-4 flex items-center justify-between gap-2 border-y border-line-subtle py-2.5
                sm:hidden
              "
            >
              <span className="text-micro font-medium text-ink-subtle">编辑视图</span>
              <Segmented
                aria-label="编辑模式"
                onChange={setMode}
                options={MODE_OPTIONS}
                size="sm"
                value={mode}
              />
            </div>

            <div
              className="
                my-6 hidden h-px bg-line-subtle
                sm:block
              "
            />

            {mode === 'visual' ? (
              <TiptapPane
                editorRef={tiptapEditorRef}
                onChange={(content) => editor.updateDraft({ content })}
                onMediaInserted={() => {
                  void editor.flushNow();
                }}
                onRequestSave={() => {
                  void editor.flushNow();
                }}
                onTocChange={setHeadings}
                value={editor.draft.content}
              />
            ) : (
              <SourcePane
                onChange={(content) => editor.updateDraft({ content })}
                onRequestSave={() => {
                  void editor.flushNow();
                }}
                value={editor.draft.content}
              />
            )}
          </article>
        </div>
      </div>

      {/* 默认收起的属性抽屉 */}
      <AttributesDrawer
        categories={options.categories}
        editor={editor}
        onOpenChange={setAttributesOpen}
        open={attributesOpen}
        tags={options.tags}
      />

      {editor.phase === 'conflict' ? (
        <ConflictDialog editor={editor} revision={editor.conflict?.server.revision ?? null} />
      ) : null}
    </div>
  );
};

const ARTICLE_ID_RE = /^\d+$/;

/** 持久化写作台宿主：跨 /articles/new → /articles/$articleId 懒创建 URL 替换时保持 WorkspaceView 与 TiptapPane 零卸载 */
const ArticleWorkspaceHost = ({ rawArticleId }: { rawArticleId: string | null }) => {
  const navigate = useNavigate();
  const router = useRouter();
  const [newSession, setNewSession] = useState<{ createdId: number | null; seq: number }>({
    createdId: null,
    seq: 0,
  });

  // 外部系统同步：路由离开刚懒创建的文章后推进会话号并清除续接标记，确保再进新建或回访都干净初始化
  useEffect(
    () =>
      router.subscribe('onResolved', ({ toLocation }) => {
        setNewSession((current) => {
          if (current.createdId === null) return current;
          if (toLocation.pathname === `/articles/${current.createdId}`) {
            return current;
          }
          return { createdId: null, seq: current.seq + 1 };
        });
      }),
    [router],
  );

  if (rawArticleId !== null) {
    const valid = ARTICLE_ID_RE.test(rawArticleId) && Number(rawArticleId) > 0;
    if (!valid) {
      return (
        <div className="grid h-full place-items-center bg-ground p-6">
          <StateBlock
            action={
              <Link className={buttonClass({ tone: 'outline' })} to="/articles">
                <ArrowLeft aria-hidden className="size-4" />
                返回文章列表
              </Link>
            }
            className="w-full max-w-md"
            description="找不到这篇文章"
            title="链接无效"
            tone="error"
          />
        </div>
      );
    }
  }

  const routeId = rawArticleId === null ? null : Number(rawArticleId);
  const isLiveNewSession = routeId === null || newSession.createdId === routeId;
  const workspaceKey = isLiveNewSession ? `new-${newSession.seq}` : `article-${routeId}`;
  const initialArticleId = isLiveNewSession ? null : routeId;

  return (
    <WorkspaceView
      initialArticleId={initialArticleId}
      key={workspaceKey}
      onCreated={
        isLiveNewSession
          ? (createdId) => {
              setNewSession((current) => ({ ...current, createdId }));
              void navigate({
                params: { articleId: String(createdId) },
                replace: true,
                to: '/articles/$articleId',
                viewTransition: false,
              });
            }
          : undefined
      }
    />
  );
};

/** /articles 父布局：列表页渲染 Outlet，写作台子路由由常驻宿主接管以保证懒创建无缝无闪烁 */
export const ArticlesRouteLayout = () => {
  const matches = useMatches();
  const workspaceMatch = matches.find(
    (match) => match.routeId === '/articles/new' || match.routeId === '/articles/$articleId',
  );

  if (!workspaceMatch) {
    return <Outlet />;
  }

  const rawArticleId =
    workspaceMatch.routeId === '/articles/$articleId'
      ? (workspaceMatch.params as { articleId: string }).articleId
      : null;

  return <ArticleWorkspaceHost rawArticleId={rawArticleId} />;
};
