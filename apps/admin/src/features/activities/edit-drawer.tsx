import type { ActivityAdmin, MusicTrack } from '@grey-flowers/contracts';
import { activityUpdateInputSchema } from '@grey-flowers/contracts';
import { useMutation } from '@tanstack/react-query';
import { ImagePlus, Images, Music2, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDropzone } from 'react-dropzone';

import { apiClient } from '@/app/api/index';
import { invalidateActivitiesAfterMutation } from '@/app/server-state/modules/activities';
import { markAssetsStale } from '@/app/server-state/modules/assets';
import { useIsDesktop } from '@/hooks/use-media-query';
import { apiErrorMessage } from '@/lib/error-message';
import { formatDuration } from '@/lib/format';
import { IMAGE_ACCEPT_MAP } from '@/lib/media-accept';
import { toast } from '@/lib/toast';
import { cn } from '@/lib/tv';
import { ActivityRichEditor } from '@/ui/editor/restricted-editor';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { AppDrawer } from '@/ui/primitives/drawer';
import { FieldLabel } from '@/ui/primitives/field';
import { AlertBanner } from '@/ui/primitives/surface';
import {
  ACTIVITY_CONTENT_LIMIT,
  ACTIVITY_CONTENT_WARN_AT,
  ACTIVITY_MAX_MUSIC,
} from '@/widgets/activity-capture-card';
import {
  ImageStrip,
  MAX_IMAGES,
  toComposerImages,
  toImageItem,
  useActivityImages,
} from '@/widgets/activity-images';
import { AssetPickerDialog } from '@/widgets/asset-picker';
import { MusicPickerDialog } from '@/widgets/music-picker';

const EditDrawerBody = ({
  activity,
  onClose,
  onExited,
  open,
}: {
  activity: ActivityAdmin;
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
}) => {
  const isDesktop = useIsDesktop();
  const [content, setContent] = useState(activity.content);
  const [music, setMusic] = useState<Array<MusicTrack>>(activity.music);
  const [error, setError] = useState('');
  const [assetOpen, setAssetOpen] = useState(false);
  const [musicPickerOpen, setMusicPickerOpen] = useState(false);

  const imageState = useActivityImages({
    initialImages: toComposerImages(activity.images),
    onRejected: setError,
  });

  const saveMutation = useMutation({
    mutationFn: (input: {
      content: string;
      images: Array<ReturnType<typeof toImageItem>>;
      musicIds: Array<number>;
    }) => apiClient.activities.update(activity.id, input),
    onError: (cause) => {
      setError(apiErrorMessage(cause));
    },
    onSuccess: async () => {
      markAssetsStale();
      await invalidateActivitiesAfterMutation();
      toast.success('动态已更新');
      onClose();
    },
  });

  const canSubmit =
    !imageState.hasUploading &&
    (content.trim().length > 0 || imageState.committedImages.length > 0 || music.length > 0) &&
    content.length <= ACTIVITY_CONTENT_LIMIT;

  const submit = () => {
    if (!canSubmit || saveMutation.isPending) return;
    const payload = {
      content,
      images: imageState.committedImages.map(toImageItem),
      musicIds: music.map((track) => track.id),
    };
    const parsed = activityUpdateInputSchema.safeParse(payload);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? '保存失败');
      return;
    }
    setError('');
    saveMutation.mutate(payload);
  };

  const { getInputProps, open: openFilePicker } = useDropzone({
    accept: IMAGE_ACCEPT_MAP,
    multiple: true,
    noClick: true,
    noDrag: true,
    noKeyboard: true,
    noPaste: true,
    onDrop: (acceptedFiles) => imageState.addUploads(acceptedFiles),
  });

  const selectedAssetIds = assetOpen
    ? new Set(
        imageState.images.map((item) => item.assetId).filter((id): id is number => id !== null),
      )
    : undefined;
  const contentNearLimit = content.length >= ACTIVITY_CONTENT_WARN_AT;

  return (
    <>
      <AppDrawer
        busy={saveMutation.isPending}
        footer={
          <div className="flex w-full items-center justify-between gap-3">
            <span
              className={cn(
                'font-mono text-micro',
                contentNearLimit ? 'text-danger-ink' : 'text-ink-subtle',
              )}
            >
              {content.length} / {ACTIVITY_CONTENT_LIMIT}
            </span>
            <div className="flex items-center gap-2">
              <Button disabled={saveMutation.isPending} onClick={onClose} tone="outline">
                取消
              </Button>
              <Button
                busy={saveMutation.isPending}
                disabled={!canSubmit}
                onClick={submit}
                tone="primary"
              >
                保存修改
              </Button>
            </div>
          </div>
        }
        onExited={onExited}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) onClose();
        }}
        open={open}
        side={isDesktop ? 'right' : 'bottom'}
        title={`编辑动态 #${String(activity.id)}`}
      >
        <input {...getInputProps()} />
        <div className="grid gap-5">
          <div className="rounded-control border border-line bg-surface p-3.5">
            <ActivityRichEditor
              onChange={setContent}
              onImageFiles={imageState.addUploads}
              onSubmit={submit}
              placeholder="编辑动态内容…"
              showFormatBar
              value={content}
            />
          </div>

          <div className="grid gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <FieldLabel>
                图片（{imageState.committedImages.length} / {MAX_IMAGES}）
              </FieldLabel>
              <div className="flex items-center gap-1.5">
                <Button
                  disabled={imageState.atLimit}
                  icon={<Images aria-hidden />}
                  onClick={() => setAssetOpen(true)}
                  size="sm"
                  tone="outline"
                >
                  资产库
                </Button>
                <Button
                  disabled={imageState.atLimit}
                  icon={<ImagePlus aria-hidden />}
                  onClick={() => openFilePicker()}
                  size="sm"
                  tone="outline"
                >
                  上传
                </Button>
              </div>
            </div>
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

          <div className="grid gap-2.5 border-t border-line-subtle pt-4">
            <div className="flex items-center justify-between gap-2">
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
                选择音乐
              </Button>
            </div>
            {music.length === 0 ? (
              <p className="text-caption text-ink-subtle">未关联音乐</p>
            ) : (
              <ul className="m-0 grid list-none gap-2 p-0">
                {music.map((track) => (
                  <li
                    className="flex items-center gap-3 rounded-control bg-surface-subtle p-2.5"
                    key={track.id}
                  >
                    <span
                      className="
                        grid size-9 shrink-0 place-items-center overflow-hidden rounded-thumb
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

          {error ? <AlertBanner tone="danger">{error}</AlertBanner> : null}
        </div>
      </AppDrawer>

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

      <MusicPickerDialog
        isOpen={musicPickerOpen}
        maxSelection={ACTIVITY_MAX_MUSIC}
        onConfirm={(tracks) => setMusic(tracks.slice(0, ACTIVITY_MAX_MUSIC))}
        onOpenChange={setMusicPickerOpen}
        selected={music}
      />
    </>
  );
};

export const ActivityEditDrawer = ({
  activity,
  onClose,
  onExited,
  open,
  session,
}: {
  activity: ActivityAdmin | null;
  onClose: () => void;
  onExited?: () => void;
  open: boolean;
  session: number;
}) => {
  if (!activity) return null;
  return (
    <EditDrawerBody
      activity={activity}
      key={session}
      onClose={onClose}
      onExited={onExited}
      open={open}
    />
  );
};
