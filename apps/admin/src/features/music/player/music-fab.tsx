import { Disc3, Loader2, Pause, Play, SkipForward } from 'lucide-react';

import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';

import { MiniProgressLine } from './seek-row';
import { selectHasNext } from './shared';

/** 移动端 64px 浮起迷你播放条（Campanula 纸白圆角浮起卡片 + 底部细进度线） */
export const MusicFab = ({ onOpen }: { onOpen: () => void }) => {
  const track = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const hasNext = usePlayerStore(selectHasNext);
  const toggle = usePlayerStore((s) => s.toggle);
  const next = usePlayerStore((s) => s.next);

  if (track === null) return null;

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';

  return (
    <div
      className="
        mx-2 mb-2 shrink-0 overflow-hidden rounded-panel border border-line-subtle bg-surface
        shadow-float vt-player
        md:hidden
      "
    >
      <div className="flex h-16 items-center gap-2.5 px-3">
        <button
          aria-label={`展开正在播放：${track.title}`}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          onClick={onOpen}
          type="button"
        >
          <div
            className="
              grid size-10 shrink-0 place-items-center overflow-hidden rounded-thumb
              bg-surface-muted
            "
          >
            {track.cover ? (
              <AssetImage alt="" className="size-full object-cover" src={track.cover} />
            ) : (
              <Disc3 aria-hidden className="size-5 text-ink-subtle" />
            )}
          </div>
          <div className="grid min-w-0 flex-1">
            <span className="truncate text-label font-medium text-ink">{track.title}</span>
            <span className="truncate text-caption text-ink-muted">
              {track.artist || '未知艺术家'}
            </span>
          </div>
        </button>

        <IconButton label={isPlaying ? '暂停' : '播放'} onClick={toggle} size="md" tone="primary">
          {isLoading ? (
            <Loader2 aria-hidden className="spin-loop" />
          ) : isPlaying ? (
            <Pause aria-hidden />
          ) : (
            <Play aria-hidden />
          )}
        </IconButton>

        <IconButton disabled={!hasNext} label="下一首" onClick={next} size="sm" tone="ghost">
          <SkipForward aria-hidden />
        </IconButton>
      </div>
      <MiniProgressLine />
    </div>
  );
};
