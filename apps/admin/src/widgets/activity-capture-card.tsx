import type { MusicTrack } from '@grey-flowers/contracts';
import { activityCreateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { del, get as idbGet, set as idbSet } from 'idb-keyval';
import { FilePenLine, ImagePlus, Images, Music2, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useDropzone } from 'react-dropzone';

import { apiClient } from '@/app/api/index';
import { invalidateActivitiesAfterMutation } from '@/app/server-state/modules/activities';
import { invalidateArticlesAfterMutation } from '@/app/server-state/modules/articles';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { apiErrorMessage } from '@/lib/error-message';
import { formatDuration } from '@/lib/format';
import { IMAGE_ACCEPT_MAP } from '@/lib/media-accept';
import { toast, toastError } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { serializeMusicDirective } from '@/ui/editor/codec/mdc-codec';
import { ActivityRichEditor } from '@/ui/editor/restricted-editor';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { AlertBanner } from '@/ui/primitives/surface';
import { Hint } from '@/ui/primitives/tooltip';

import type { ComposerImage } from './activity-images';
import { ImageStrip, toComposerImages, toImageItem, useActivityImages } from './activity-images';
import { AssetPickerDialog } from './asset-picker';
import { MusicPickerDialog } from './music-picker';

export const ACTIVITY_MAX_MUSIC = 12;
export const ACTIVITY_CONTENT_LIMIT = 8192;
export const ACTIVITY_CONTENT_WARN_AT = 7900;

const DRAFT_STORAGE_KEY = 'gf.activity-draft.new';
const MD_PREFIX_RE = /^[#>*`\-\s]+/;
const MD_INLINE_RE = /[*_`~[\]]/g;

interface StoredActivityDraft {
  content: string;
  images: Array<{ assetId: number | null; url: string }>;
  music: Array<MusicTrack>;
  savedAt: number;
}

const deriveDraftTitle = (markdown: string): string => {
  for (const rawLine of markdown.split('\n')) {
    const cleaned = rawLine.replace(MD_PREFIX_RE, '').replace(MD_INLINE_RE, '').trim();
    if (cleaned.length > 0) {
      return cleaned.length > 48 ? cleaned.slice(0, 48) : cleaned;
    }
  }
  return '无题草稿';
};

const buildPromotedMarkdown = (
  markdown: string,
  images: ReadonlyArray<ComposerImage>,
  tracks: ReadonlyArray<MusicTrack>,
): string => {
  const sections: Array<string> = [];
  const trimmed = markdown.trimEnd();
  if (trimmed.length > 0) sections.push(trimmed);

  for (const image of images) {
    const attr = image.assetId !== null ? `{asset-id=${image.assetId}}` : '';
    sections.push(`![](${image.url})${attr}`);
  }

  if (tracks.length > 0) {
    sections.push(serializeMusicDirective(tracks.map((track) => track.id)));
  }

  return sections.join('\n\n');
};

/** 首页个人书桌与动态流顶部共享的随手记卡片：聚焦即展开格式条与按需附件区，支持 IDB 防丢与一键转文章草稿 */
export const ActivityCaptureCard = ({
  className,
  placeholder = '此刻想记下什么？支持 Markdown、拖入图片或挂一首歌…',
}: {
  className?: string;
  placeholder?: string;
}) => {
  const navigate = useNavigate();

  const [content, setContent] = useState('');
  const [music, setMusic] = useState<Array<MusicTrack>>([]);
  const [error, setError] = useState('');
  const [assetOpen, setAssetOpen] = useState(false);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [restoreCandidate, setRestoreCandidate] = useState<StoredActivityDraft | null>(null);

  const imageState = useActivityImages({ onRejected: setError });

  // 外部系统同步：挂载时从本机 IndexedDB 检查是否有未发出的随手记草稿
  useEffect(() => {
    let cancelled = false;
    const loadDraft = async () => {
      try {
        const stored = await idbGet<StoredActivityDraft>(DRAFT_STORAGE_KEY);
        if (cancelled) return;
        if (
          stored &&
          (stored.content.trim().length > 0 || stored.images.length > 0 || stored.music.length > 0)
        ) {
          setRestoreCandidate(stored);
        }
        setHydrated(true);
      } catch {
        if (!cancelled) setHydrated(true);
      }
    };
    void loadDraft();
    return () => {
      cancelled = true;
    };
  }, []);

  // 外部系统同步：防抖持久化当前未发出的随手记到本机 IndexedDB
  useEffect(() => {
    if (!hydrated || restoreCandidate !== null) return undefined;
    const hasDraft =
      content.trim().length > 0 || imageState.committedImages.length > 0 || music.length > 0;
    const timer = window.setTimeout(() => {
      if (hasDraft) {
        const snapshot: StoredActivityDraft = {
          content,
          images: imageState.committedImages.map((image) => ({
            assetId: image.assetId,
            url: image.url,
          })),
          music,
          savedAt: Date.now(),
        };
        void idbSet(DRAFT_STORAGE_KEY, snapshot).catch(() => undefined);
      } else {
        void del(DRAFT_STORAGE_KEY).catch(() => undefined);
      }
    }, 450);
    return () => window.clearTimeout(timer);
  }, [content, hydrated, imageState.committedImages, music, restoreCandidate]);

  const handleContentChange = (next: string) => {
    setContent(next);
    if (restoreCandidate !== null && next.trim().length > 0) {
      setRestoreCandidate(null);
    }
  };

  const handleAddUploads = (files: Array<File>) => {
    setDragActive(false);
    if (restoreCandidate !== null && files.length > 0) {
      setRestoreCandidate(null);
    }
    imageState.addUploads(files);
  };

  const handleToggleAsset = (asset: { id: number; deliveryUrl: string }) => {
    if (restoreCandidate !== null) setRestoreCandidate(null);
    imageState.toggleAsset(asset);
  };

  const handleConfirmMusic = (tracks: Array<MusicTrack>) => {
    if (restoreCandidate !== null && tracks.length > 0) setRestoreCandidate(null);
    setMusic(tracks.slice(0, ACTIVITY_MAX_MUSIC));
  };

  const publishMutation = useMutation({
    mutationFn: (input: {
      content: string;
      images: Array<ReturnType<typeof toImageItem>>;
      musicIds: Array<number>;
    }) => apiClient.activities.create(input),
    onError: (cause) => {
      setError(apiErrorMessage(cause));
    },
    onSuccess: async () => {
      markAssetsStale();
      await invalidateActivitiesAfterMutation();
      await del(DRAFT_STORAGE_KEY).catch(() => undefined);
      setContent('');
      imageState.setImages([]);
      setMusic([]);
      setError('');
      setRestoreCandidate(null);
      toast.success('动态已发布');
    },
  });

  const promoteMutation = useMutation({
    mutationFn: async () => {
      const promotedContent = buildPromotedMarkdown(content, imageState.committedImages, music);
      const title = deriveDraftTitle(content);
      return apiClient.articles.create({
        content: promotedContent,
        slug: `draft-${Date.now()}`,
        title,
      });
    },
    onError: (cause) => {
      toastError(cause);
    },
    onSuccess: async (created) => {
      await invalidateArticlesAfterMutation();
      await del(DRAFT_STORAGE_KEY).catch(() => undefined);
      setContent('');
      imageState.setImages([]);
      setMusic([]);
      setRestoreCandidate(null);
      toast.success('已转为文章草稿');
      void navigate({
        params: { articleId: String(created.id) },
        to: '/articles/$articleId',
      });
    },
  });

  const hasContentOrMedia =
    content.trim().length > 0 || imageState.committedImages.length > 0 || music.length > 0;
  const canSubmit =
    !imageState.hasUploading && hasContentOrMedia && content.length <= ACTIVITY_CONTENT_LIMIT;

  const submit = () => {
    if (!canSubmit || publishMutation.isPending) return;
    const payload = {
      content,
      images: imageState.committedImages.map(toImageItem),
      musicIds: music.map((track) => track.id),
    };
    const parsed = activityCreateInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '提交失败');
      return;
    }
    setError('');
    publishMutation.mutate(payload);
  };

  const {
    getInputProps,
    getRootProps,
    open: openFilePicker,
  } = useDropzone({
    accept: IMAGE_ACCEPT_MAP,
    multiple: true,
    noClick: true,
    noKeyboard: true,
    noPaste: true,
    onDragEnter: () => setDragActive(true),
    onDragLeave: (event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node)) {
        setDragActive(false);
      }
    },
    onDrop: (acceptedFiles) => {
      handleAddUploads(acceptedFiles);
      setDragActive(false);
    },
  });

  const showDropOverlay = dragActive && imageState.dragIndex === null;
  const keepExpanded =
    content.trim().length > 0 ||
    imageState.images.length > 0 ||
    music.length > 0 ||
    error.length > 0 ||
    assetOpen ||
    musicPickerOpen ||
    publishMutation.isPending;
  const contentNearLimit = content.length >= ACTIVITY_CONTENT_WARN_AT;
  const selectedAssetIds = assetOpen
    ? new Set(
        imageState.images.map((item) => item.assetId).filter((id): id is number => id !== null),
      )
    : undefined;

  return (
    <section
      {...getRootProps()}
      aria-label="随手记"
      className={cn(
        `
          group/capture relative rounded-panel bg-surface p-4 shadow-ambient transition-shadow
          duration-state ease-out-soft
          focus-within:ring-2 focus-within:ring-accent-focus/35
          md:p-5
        `,
        className,
      )}
    >
      <input {...getInputProps()} />

      {restoreCandidate ? (
        <AlertBanner
          action={
            <div className="flex items-center gap-1.5">
              <Button
                onClick={() => {
                  setRestoreCandidate(null);
                  void del(DRAFT_STORAGE_KEY).catch(() => undefined);
                }}
                size="sm"
                tone="ghost"
              >
                放弃
              </Button>
              <Button
                onClick={() => {
                  setContent(restoreCandidate.content);
                  imageState.setImages(toComposerImages(restoreCandidate.images));
                  setMusic(restoreCandidate.music);
                  setRestoreCandidate(null);
                }}
                size="sm"
                tone="primary"
              >
                恢复
              </Button>
            </div>
          }
          className="mb-3"
          tone="local"
        >
          本机存着一条未发出的随手记
        </AlertBanner>
      ) : null}

      <ActivityRichEditor
        formatBarClassName={cn(
          'grid transition-[grid-template-rows,opacity] duration-move-panel ease-out-soft',
          keepExpanded
            ? 'grid-rows-[1fr] opacity-100'
            : `
              grid-rows-[0fr] opacity-0
              group-has-focus-within/capture:grid-rows-[1fr]
              group-has-focus-within/capture:opacity-100
            `,
        )}
        onChange={handleContentChange}
        onImageFiles={handleAddUploads}
        onSubmit={submit}
        placeholder={placeholder}
        showFormatBar
        value={content}
      />

      {/* 按需附件区：仅在添加图片或音乐后出现 */}
      {imageState.images.length > 0 ? (
        <div className="mt-3 border-t border-line-subtle pt-3">
          <ImageStrip
            atLimit={imageState.atLimit}
            compact
            dragIndex={imageState.dragIndex}
            images={imageState.images}
            onDragIndexChange={imageState.setDragIndex}
            onRemove={imageState.removeImage}
            onReorder={imageState.reorderImage}
            onRetry={imageState.retryImage}
          />
        </div>
      ) : null}

      {music.length > 0 ? (
        <ul className="m-0 mt-3 flex list-none flex-wrap gap-1.5 border-t border-line-subtle p-0 pt-3">
          {music.map((track) => (
            <li
              className="
                inline-flex max-w-full items-center gap-2 rounded-pill bg-surface-subtle py-1 pr-1.5
                pl-2.5 text-caption text-ink
              "
              key={track.id}
            >
              <span
                className="
                  grid size-5 shrink-0 place-items-center overflow-hidden rounded-pill
                  bg-accent-wash
                "
              >
                {track.cover ? (
                  <AssetImage alt="" className="size-full object-cover" src={track.cover} />
                ) : (
                  <Music2 aria-hidden className="size-3 text-accent-solid" />
                )}
              </span>
              <span className="max-w-40 truncate font-medium">{track.title}</span>
              <span
                className="
                  hidden font-mono text-micro text-ink-subtle
                  sm:inline
                "
              >
                {formatDuration(track.seconds)}
              </span>
              <IconButton
                label={`移除 ${track.title}`}
                onClick={() =>
                  setMusic((current) => current.filter((item) => item.id !== track.id))
                }
                size="sm"
                tone="ghost"
              >
                <X aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <AlertBanner className="mt-3" tone="danger">
          {error}
        </AlertBanner>
      ) : null}

      {/* 工具条：默认静默收起，聚焦或有内容时平滑 CSS Grid 展开 */}
      <div
        className={cn(
          `grid transition-[grid-template-rows,opacity,margin] duration-move-panel ease-out-soft`,
          keepExpanded
            ? 'mt-3 grid-rows-[1fr] opacity-100'
            : `
              grid-rows-[0fr] opacity-0
              group-has-focus-within/capture:mt-3 group-has-focus-within/capture:grid-rows-[1fr]
              group-has-focus-within/capture:opacity-100
            `,
        )}
      >
        <div className="overflow-hidden">
          <div
            className="
              flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-3
            "
          >
            <div className="flex items-center gap-1">
              <Hint label="上传图片" side="top">
                <IconButton
                  disabled={imageState.atLimit}
                  label="上传图片"
                  onClick={() => openFilePicker()}
                  size="sm"
                  tone="ghost"
                >
                  <ImagePlus aria-hidden />
                </IconButton>
              </Hint>
              <Hint label="从资产库选图" side="top">
                <IconButton
                  disabled={imageState.atLimit}
                  label="从资产库选图"
                  onClick={() => setAssetOpen(true)}
                  size="sm"
                  tone="ghost"
                >
                  <Images aria-hidden />
                </IconButton>
              </Hint>
              <Hint label="关联音乐" side="top">
                <IconButton
                  disabled={music.length >= ACTIVITY_MAX_MUSIC}
                  label="关联音乐"
                  onClick={() => setMusicPickerOpen(true)}
                  size="sm"
                  tone="ghost"
                >
                  <Music2 aria-hidden />
                </IconButton>
              </Hint>
              {content.length > 0 ? (
                <span
                  className={cn(
                    'ml-1 font-mono text-micro',
                    contentNearLimit ? 'text-danger-ink' : 'text-ink-subtle',
                  )}
                >
                  {content.length} / {ACTIVITY_CONTENT_LIMIT}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              {hasContentOrMedia ? (
                <Button
                  busy={promoteMutation.isPending}
                  disabled={publishMutation.isPending || imageState.hasUploading}
                  icon={<FilePenLine aria-hidden />}
                  onClick={() => promoteMutation.mutate()}
                  size="sm"
                  tone="ghost"
                >
                  转为文章草稿
                </Button>
              ) : null}
              <Button
                busy={publishMutation.isPending}
                disabled={!canSubmit || promoteMutation.isPending}
                icon={<Send aria-hidden />}
                onClick={submit}
                size="sm"
                tone="primary"
              >
                发布
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 拖拽图片覆盖提示 */}
      {showDropOverlay ? (
        <div
          className="
            pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-panel border-2
            border-dashed border-accent-focus bg-accent-wash/85
          "
        >
          <span
            className="
              rounded-pill bg-surface px-4 py-2 text-label font-medium text-accent-solid
              shadow-ambient
            "
          >
            松开以添加图片
          </span>
        </div>
      ) : null}

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setAssetOpen(false)}
        onDone={() => setAssetOpen(false)}
        onSelect={handleToggleAsset}
        open={assetOpen}
        selectedAssetIds={selectedAssetIds}
        selectionCount={imageState.images.length}
        title="选择动态图片"
      />

      <MusicPickerDialog
        isOpen={musicPickerOpen}
        maxSelection={ACTIVITY_MAX_MUSIC}
        onConfirm={handleConfirmMusic}
        onOpenChange={setMusicPickerOpen}
        selected={music}
      />
    </section>
  );
};
