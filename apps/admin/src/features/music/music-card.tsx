import type { MusicAdmin } from '@grey-flowers/contracts';
import { Link } from '@tanstack/react-router';
import { Disc3, Info, Pause, Pencil, Play, Trash2 } from 'lucide-react';

import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/tv';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Badge } from '@/ui/primitives/surface';

export const MusicCard = ({
  isCurrent,
  isPlaying,
  music,
  onDelete,
  onEdit,
  onPlayToggle,
}: {
  isCurrent: boolean;
  isPlaying: boolean;
  music: MusicAdmin;
  onDelete: () => void;
  onEdit: () => void;
  onPlayToggle: () => void;
}) => {
  const cover = music.coverAsset?.deliveryUrl ?? music.cover;
  const playLabel = isCurrent && isPlaying ? `暂停 ${music.title}` : `播放 ${music.title}`;

  return (
    <article
      className={cn(
        `
          group flex h-full flex-col overflow-hidden rounded-panel shadow-ambient
          transition-[background-color,box-shadow] duration-state ease-out-soft
          mouse:hover:shadow-float
        `,
        isCurrent ? 'bg-accent-wash ring-1 ring-accent-line' : 'bg-surface',
      )}
    >
      <div
        className="
          relative grid aspect-square w-full place-items-center overflow-hidden bg-surface-subtle
        "
      >
        {cover ? (
          <AssetImage alt="" className="absolute inset-0 size-full object-cover" src={cover} />
        ) : (
          <Disc3 aria-hidden className="size-9 text-ink-subtle" />
        )}

        {/* 桌面：悬浮或当前播放时揭示播放圆钮 */}
        <button
          aria-label={playLabel}
          className="
            absolute inset-0 hidden cursor-pointer place-items-center
            md:grid
          "
          onClick={onPlayToggle}
          type="button"
        >
          <span
            className={cn(
              `
                absolute inset-0 grid place-items-center bg-scrim transition-opacity duration-state
                ease-out-soft
              `,
              !isCurrent &&
                `
                  opacity-0
                  group-focus-within:opacity-100
                  mouse:group-hover:opacity-100
                `,
            )}
          >
            <span
              className="
                grid size-12 press place-items-center rounded-pill bg-accent-solid text-ink-on-solid
                shadow-float
              "
            >
              {isCurrent && isPlaying ? (
                <Pause aria-hidden className="size-5" />
              ) : (
                <Play aria-hidden className="size-5 translate-x-0.5" />
              )}
            </span>
          </span>
        </button>

        {/* 移动端：常显播放/暂停圆钮 */}
        <button
          aria-label={playLabel}
          className="
            absolute right-2.5 bottom-2.5 grid size-10 press place-items-center rounded-pill
            bg-accent-solid text-ink-on-solid shadow-float
            md:hidden
          "
          onClick={onPlayToggle}
          type="button"
        >
          {isCurrent && isPlaying ? (
            <Pause aria-hidden className="size-4.5" />
          ) : (
            <Play aria-hidden className="size-4.5 translate-x-0.5" />
          )}
        </button>
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <span
            className={cn(
              'truncate text-body font-semibold',
              isCurrent ? 'text-accent-solid' : 'text-ink',
            )}
          >
            {music.title}
          </span>
          {music.inActivity ? (
            <Badge pill tone="accent">
              动态中
            </Badge>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-2 font-mono text-caption text-ink-subtle">
          <span className="min-w-0 truncate">
            {`${music.artist || '未知艺术家'} · ${music.album || '未知专辑'}`}
          </span>
          <span className="shrink-0">{formatDuration(music.seconds)}</span>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-micro text-ink-subtle">
            {isCurrent && isPlaying ? (
              <>
                <span aria-hidden className="flex h-3 items-end gap-0.5">
                  <span className="h-2 w-0.5 now-bar rounded-pill bg-accent-focus" />
                  <span className="h-3 w-0.5 now-bar rounded-pill bg-accent-focus" />
                  <span className="h-1.5 w-0.5 now-bar rounded-pill bg-accent-focus" />
                </span>
                <span className="text-accent-solid">播放中</span>
              </>
            ) : isCurrent ? (
              <span className="text-accent-solid">已暂停</span>
            ) : (
              `#${String(music.id)}`
            )}
          </span>
          <span className="flex shrink-0 items-center gap-0.5">
            <Link
              aria-label={`查看 ${music.title} 的详情`}
              className="
                grid size-8 press place-items-center rounded-pill text-ink-muted transition-colors
                duration-feedback ease-out-soft
                mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
                [&_svg]:size-4
              "
              params={{ musicId: String(music.id) }}
              to="/music/$musicId"
            >
              <Info aria-hidden />
            </Link>
            <IconButton label={`编辑 ${music.title}`} onClick={onEdit} size="sm" tone="ghost">
              <Pencil aria-hidden />
            </IconButton>
            <IconButton
              className="
                text-ink-subtle
                mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
              "
              label={`删除 ${music.title}`}
              onClick={onDelete}
              size="sm"
              tone="ghost"
            >
              <Trash2 aria-hidden />
            </IconButton>
          </span>
        </div>
      </div>
    </article>
  );
};
