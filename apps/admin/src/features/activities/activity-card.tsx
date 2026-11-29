import type { ActivityAdmin } from '@grey-flowers/contracts';
import { Pause, Pencil, Play, Trash2 } from 'lucide-react';

import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { MetaLine } from '@/ui/primitives/surface';

import { activityContentPreview, activityImageGridClass } from './display';

export const ActivityCard = ({
  activity,
  onDelete,
  onEdit,
  onPlayTrack,
  playingTrackId,
}: {
  activity: ActivityAdmin;
  onDelete: () => void;
  onEdit: () => void;
  onPlayTrack: (index: number) => void;
  playingTrackId: number | null;
}) => {
  const preview = activityContentPreview(activity.content);
  const imageCount = activity.images.length;

  return (
    <article
      className="
        grid gap-3.5 rounded-panel bg-surface p-5 shadow-ambient transition-shadow duration-feedback
        ease-out-soft
        mouse:hover:shadow-float
      "
    >
      {preview ? (
        <p className="m-0 line-clamp-6 text-body whitespace-pre-line text-ink">{preview}</p>
      ) : null}

      {imageCount > 0 ? (
        <div className={cn('grid gap-1.5', activityImageGridClass(imageCount))}>
          {activity.images.map((image) => (
            <span
              className={cn(
                'w-full overflow-hidden rounded-control bg-surface-subtle',
                imageCount === 1 ? 'aspect-4/3 max-w-md' : 'aspect-square',
              )}
              key={image.assetId !== null ? `asset-${String(image.assetId)}` : image.url}
            >
              <AssetImage alt="动态图片" className="size-full object-cover" src={image.url} />
            </span>
          ))}
        </div>
      ) : null}

      {activity.music.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {activity.music.map((track, index) => {
            const isPlaying = track.id === playingTrackId;
            return (
              <button
                aria-label={`${isPlaying ? '暂停' : '播放'} ${track.title}`}
                className={cn(
                  `
                    inline-flex h-8 press items-center gap-1.5 rounded-pill px-3 text-caption
                    transition-colors duration-feedback ease-out-soft
                  `,
                  isPlaying
                    ? 'bg-accent-wash font-medium text-accent-solid'
                    : `
                      bg-surface-subtle text-ink-secondary
                      mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
                    `,
                )}
                key={track.id}
                onClick={() => onPlayTrack(index)}
                type="button"
              >
                {isPlaying ? (
                  <Pause aria-hidden className="size-3 shrink-0" />
                ) : (
                  <Play aria-hidden className="size-3 shrink-0" />
                )}
                <span className="max-w-44 truncate">{track.title}</span>
                <span className="max-w-28 truncate text-ink-subtle">
                  {track.artist || '未知艺术家'}
                </span>
                {isPlaying ? (
                  <span aria-hidden className="ml-0.5 flex h-3 items-end gap-0.5">
                    <span className="h-2 w-0.5 now-bar rounded-pill bg-accent-focus" />
                    <span className="h-3 w-0.5 now-bar rounded-pill bg-accent-focus" />
                    <span className="h-1.5 w-0.5 now-bar rounded-pill bg-accent-focus" />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}

      <MetaLine className="border-t border-line-subtle pt-3">
        <span>{formatDateTime(activity.publishedAt)}</span>
        <span className="ml-auto">
          #{String(activity.id)}
          {activity.editedAt !== activity.publishedAt ? ' · 已编辑' : ''}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <IconButton
            label={`编辑动态 #${String(activity.id)}`}
            onClick={onEdit}
            size="sm"
            tone="ghost"
          >
            <Pencil aria-hidden />
          </IconButton>
          <IconButton
            className="
              text-ink-subtle
              mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
            "
            label={`删除动态 #${String(activity.id)}`}
            onClick={onDelete}
            size="sm"
            tone="ghost"
          >
            <Trash2 aria-hidden />
          </IconButton>
        </span>
      </MetaLine>
    </article>
  );
};
