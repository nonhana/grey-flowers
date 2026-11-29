import type { ActivityAdmin, MusicTrack } from '@grey-flowers/contracts';
import { activityCreateInputSchema, activityUpdateInputSchema } from '@grey-flowers/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, ExternalLink, Music2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';

import { apiClient } from '@/app/api/index';
import {
  activityDetailOptions,
  invalidateActivitiesAfterMutation,
} from '@/app/server-state/modules/activities';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { usePasteFiles } from '@/hooks/use-paste-files';
import { apiErrorMessage } from '@/lib/error-message';
import { formatDuration } from '@/lib/format';
import { fileMatchesAccept, IMAGE_ACCEPT_MAP } from '@/lib/media-accept';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { ActivityRichEditor } from '@/ui/editor/restricted-editor';
import { AssetImage } from '@/ui/image';
import { Button, buttonClass, IconButton } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';
import { FieldLabel } from '@/ui/primitives/field';
import { AlertBanner, Bone, StateBlock } from '@/ui/primitives/surface';
import {
  ACTIVITY_CONTENT_LIMIT,
  ACTIVITY_CONTENT_WARN_AT,
  ACTIVITY_MAX_MUSIC,
} from '@/widgets/activity-capture-card';
import {
  ImageStrip,
  toComposerImages,
  toImageItem,
  useActivityImages,
} from '@/widgets/activity-images';
import { AssetPickerDialog } from '@/widgets/asset-picker';
import { MusicPickerDialog } from '@/widgets/music-picker';

/** 独立动态编写页（兼容 /activities/new 与 /activities/$activityId/edit 深链） */
const ActivityComposer = ({ activity }: { activity: ActivityAdmin | null }) => {
  const navigate = useNavigate();
  const editingId = activity?.id ?? null;

  const [content, setContent] = useState(activity?.content ?? '');
  const [music, setMusic] = useState<Array<MusicTrack>>(activity?.music ?? []);
  const [error, setError] = useState('');
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const imageState = useActivityImages({
    initialImages: activity ? toComposerImages(activity.images) : [],
    onRejected: setError,
  });

  const submitMutation = useMutation({
    mutationFn: (input: {
      content: string;
      images: Array<ReturnType<typeof toImageItem>>;
      musicIds: Array<number>;
    }) =>
      editingId !== null
        ? apiClient.activities.update(editingId, input)
        : apiClient.activities.create(input),
    onError: (cause) => {
      setError(apiErrorMessage(cause));
    },
    onSuccess: async () => {
      markAssetsStale();
      await invalidateActivitiesAfterMutation();
      toast.success(editingId !== null ? '动态已更新' : '动态已发布');
      await navigate({ to: '/activities' });
    },
  });

  const canSubmit =
    !imageState.hasUploading &&
    (content.trim().length > 0 || imageState.committedImages.length > 0 || music.length > 0) &&
    content.length <= ACTIVITY_CONTENT_LIMIT;

  const submit = () => {
    if (!canSubmit || submitMutation.isPending) return;
    const draft = {
      content,
      images: imageState.committedImages.map(toImageItem),
      musicIds: music.map((track) => track.id),
    };
    const parsed =
      editingId !== null
        ? activityUpdateInputSchema.safeParse(draft)
        : activityCreateInputSchema.safeParse(draft);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '提交失败');
      return;
    }
    setError('');
    submitMutation.mutate(draft);
  };

  const contentNearLimit = content.length >= ACTIVITY_CONTENT_WARN_AT;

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
      imageState.addUploads(acceptedFiles);
      setDragActive(false);
    },
  });

  usePasteFiles({
    enabled: true,
    onFiles: (files) => {
      const imageFiles = files.filter((file) => fileMatchesAccept(IMAGE_ACCEPT_MAP, file));
      if (imageFiles.length > 0) imageState.addUploads(imageFiles);
    },
  });

  const showDropOverlay = dragActive && imageState.dragIndex === null;
  const selectedAssetIds = assetOpen
    ? new Set(
        imageState.images.map((item) => item.assetId).filter((id): id is number => id !== null),
      )
    : undefined;
  const lightboxImage = lightbox !== null ? imageState.images[lightbox] : undefined;

  return (
    <div {...getRootProps()} className="flex h-full min-h-0 flex-col bg-ground">
      <input {...getInputProps()} />
      <header
        className="
          relative z-10 flex min-h-13 shrink-0 items-center justify-between gap-3 border-b
          border-line-subtle bg-ground px-3 pt-[env(safe-area-inset-top)] vt-workspace-bar
          md:px-5
        "
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <Link
            aria-label="返回动态列表"
            className="
              grid size-9 shrink-0 press place-items-center rounded-pill text-ink-muted
              transition-colors duration-feedback ease-out-soft
              mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
            "
            to="/activities"
          >
            <ArrowLeft aria-hidden className="size-4.5" />
          </Link>
          <span className="truncate text-label font-semibold text-ink">
            {editingId !== null ? `编辑动态 #${String(editingId)}` : '记一条动态'}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            className={cn(
              'font-mono text-micro',
              contentNearLimit ? 'text-danger-ink' : 'text-ink-subtle',
            )}
          >
            {content.length} / {ACTIVITY_CONTENT_LIMIT}
          </span>
          <Button
            busy={submitMutation.isPending}
            disabled={!canSubmit}
            onClick={submit}
            size="md"
            tone="primary"
          >
            {editingId !== null ? '保存' : '发布'}
          </Button>
        </div>
      </header>

      <div
        className="
          min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6
          md:p-8
        "
      >
        <div className="mx-auto grid max-w-2xl gap-5">
          <section
            className="
              rounded-panel bg-surface p-5 shadow-ambient
              md:p-6
            "
          >
            <ActivityRichEditor
              onChange={setContent}
              onImageFiles={(files) => {
                setDragActive(false);
                imageState.addUploads(files);
              }}
              onSubmit={submit}
              placeholder="此刻想记下什么？按 ⌘+Enter 发布…"
              showFormatBar
              value={content}
            />
          </section>

          <section className="overflow-hidden rounded-panel bg-surface shadow-ambient">
            <ImageStrip
              atLimit={imageState.atLimit}
              dragIndex={imageState.dragIndex}
              images={imageState.images}
              onDragIndexChange={imageState.setDragIndex}
              onOpenAssets={() => setAssetOpen(true)}
              onOpenFilePicker={() => openFilePicker()}
              onPreview={setLightbox}
              onRemove={imageState.removeImage}
              onReorder={imageState.reorderImage}
              onRetry={imageState.retryImage}
            />

            <div
              className="
                grid gap-3 border-t border-line-subtle p-4
                md:px-5
              "
            >
              <div className="flex items-center justify-between gap-3">
                <FieldLabel>
                  音乐（{music.length} / {ACTIVITY_MAX_MUSIC}）
                </FieldLabel>
                <Button
                  disabled={music.length >= ACTIVITY_MAX_MUSIC}
                  icon={<Music2 aria-hidden />}
                  onClick={() => setMusicPickerOpen(true)}
                  size="sm"
                  tone="outline"
                >
                  添加音乐
                </Button>
              </div>
              {music.length === 0 ? (
                <p className="text-caption text-ink-subtle">从音乐库挑选音乐关联到这条动态</p>
              ) : (
                <ul
                  className="
                    m-0 grid list-none gap-2 p-0
                    sm:grid-cols-2
                  "
                >
                  {music.map((track) => (
                    <li
                      className="flex items-center gap-3 rounded-control bg-surface-subtle p-2.5"
                      key={track.id}
                    >
                      <span
                        className="
                          grid size-10 shrink-0 place-items-center overflow-hidden rounded-thumb
                          bg-accent-wash
                        "
                      >
                        {track.cover ? (
                          <AssetImage alt="" className="size-full object-cover" src={track.cover} />
                        ) : (
                          <Music2 aria-hidden className="size-4 text-accent-solid" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-label font-medium text-ink">
                          {track.title}
                        </span>
                        <span className="block truncate font-mono text-micro text-ink-subtle">
                          {track.artist || '未知艺术家'} · {formatDuration(track.seconds)}
                        </span>
                      </span>
                      <IconButton
                        className="
                          text-ink-subtle
                          mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
                        "
                        label={`移除 ${track.title}`}
                        onClick={() =>
                          setMusic((current) => current.filter((item) => item.id !== track.id))
                        }
                        size="sm"
                        tone="ghost"
                      >
                        <Trash2 aria-hidden />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}
        </div>
      </div>

      {showDropOverlay ? (
        <div
          className="
            pointer-events-none fixed inset-0 z-40 grid place-items-center bg-scrim
            transition-opacity duration-state ease-out-soft
          "
        >
          <span
            className="
              rounded-pill bg-surface px-6 py-3 text-label font-medium text-accent-solid
              shadow-float
            "
          >
            松开以添加图片
          </span>
        </div>
      ) : null}

      <MusicPickerDialog
        isOpen={musicPickerOpen}
        maxSelection={ACTIVITY_MAX_MUSIC}
        onConfirm={(tracks) => setMusic(tracks.slice(0, ACTIVITY_MAX_MUSIC))}
        onOpenChange={setMusicPickerOpen}
        selected={music}
      />

      <AssetPickerDialog
        mediaType="IMAGE"
        onClose={() => setAssetOpen(false)}
        onDone={() => setAssetOpen(false)}
        onSelect={imageState.toggleAsset}
        open={assetOpen}
        selectedAssetIds={selectedAssetIds}
        selectionCount={imageState.images.length}
        title="选择动态图片"
      />

      <AppDialog
        onOpenChange={(open) => {
          if (!open) setLightbox(null);
        }}
        open={lightbox !== null}
        size="editor"
        title={`图片 ${lightbox !== null ? lightbox + 1 : ''}`}
      >
        {lightboxImage ? (
          <div className="grid gap-3">
            <img
              alt="动态图片预览"
              className="max-h-[70dvh] w-full rounded-control object-contain"
              src={lightboxImage.url}
            />
            <div className="flex justify-end">
              <Button
                icon={<ExternalLink aria-hidden />}
                onClick={() => window.open(lightboxImage.url, '_blank', 'noopener,noreferrer')}
                size="sm"
                tone="ghost"
              >
                在新标签打开原图
              </Button>
            </div>
          </div>
        ) : null}
      </AppDialog>
    </div>
  );
};

const ACTIVITY_ID_RE = /^\d+$/;

export const ActivityComposePage = () => {
  const params = useParams({ strict: false });
  const rawId = params.activityId ?? null;
  const editingId =
    rawId !== null && ACTIVITY_ID_RE.test(rawId) && Number(rawId) > 0 ? Number(rawId) : null;
  const invalid = rawId !== null && editingId === null;

  const detailQuery = useQuery(activityDetailOptions(editingId));

  if (invalid) {
    return (
      <div className="grid h-full flex-1 place-items-center bg-ground p-6">
        <StateBlock
          action={
            <Link className={buttonClass({ tone: 'outline' })} to="/activities">
              <ArrowLeft aria-hidden className="size-4" />
              返回动态列表
            </Link>
          }
          className="w-full max-w-md"
          description="找不到这条动态"
          title="链接无效"
          tone="error"
        />
      </div>
    );
  }
  if (editingId === null) {
    return <ActivityComposer activity={null} />;
  }

  if (detailQuery.isPending && detailQuery.isFetching) {
    return (
      <div className="grid h-full flex-1 place-items-center bg-ground p-6">
        <div className="grid w-full max-w-2xl gap-4 rounded-panel bg-surface p-6 shadow-ambient">
          <Bone className="h-5 w-1/3" />
          <Bone className="h-24 w-full" />
        </div>
      </div>
    );
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <div className="grid h-full flex-1 place-items-center bg-ground p-6">
        <StateBlock
          action={
            <div className="flex items-center gap-2">
              <Button onClick={() => void detailQuery.refetch()} tone="primary">
                重试
              </Button>
              <Link className={buttonClass({ tone: 'outline' })} to="/activities">
                <ArrowLeft aria-hidden className="size-4" />
                返回动态列表
              </Link>
            </div>
          }
          className="w-full max-w-md"
          description={apiErrorMessage(detailQuery.error) || '无法加载这条动态'}
          title="加载失败"
          tone="error"
        />
      </div>
    );
  }

  return <ActivityComposer activity={detailQuery.data} key={editingId} />;
};
