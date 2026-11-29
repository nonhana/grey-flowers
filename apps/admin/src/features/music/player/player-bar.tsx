import { Disc3, Loader2, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';

import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';
import { Hint } from '@/ui/primitives/tooltip';

import { SeekRow, TimeReadout } from './seek-row';
import { LOOP_ICON, LOOP_LABEL, selectHasNext, selectHasPrev, VolumeIcon } from './shared';
import { TrackSlider } from './track-slider';

export const PlayerBar = ({ onOpenSheet }: { onOpenSheet: () => void }) => {
  const track = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const loopMode = usePlayerStore((s) => s.loopMode);
  const muted = usePlayerStore((s) => s.muted);
  const volume = usePlayerStore((s) => s.volume);
  const hasPrev = usePlayerStore(selectHasPrev);
  const hasNext = usePlayerStore(selectHasNext);
  const prev = usePlayerStore((s) => s.prev);
  const toggle = usePlayerStore((s) => s.toggle);
  const next = usePlayerStore((s) => s.next);
  const cycleLoopMode = usePlayerStore((s) => s.cycleLoopMode);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const stop = usePlayerStore((s) => s.stop);

  if (track === null) return null;

  const LoopIcon = LOOP_ICON[loopMode];
  const loopActive = loopMode !== 'off';
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';

  return (
    <div
      className="
        relative hidden h-20 shrink-0 items-center gap-4 border-t border-line-subtle bg-surface px-5
        shadow-float vt-player
        md:grid md:grid-cols-[1fr_minmax(0,22rem)_1fr]
      "
    >
      <SeekRow layout="edge" />

      {/* 左：播控 + 时间 */}
      <div className="flex items-center gap-1.5 justify-self-start">
        <IconButton disabled={!hasPrev} label="上一首" onClick={prev} size="sm" tone="ghost">
          <SkipBack aria-hidden />
        </IconButton>
        <IconButton label={isPlaying ? '暂停' : '播放'} onClick={toggle} size="lg" tone="primary">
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
        <TimeReadout
          className="
            ml-2 hidden
            lg:inline
          "
        />
      </div>

      {/* 中：封面与曲目信息 */}
      <button
        aria-label={`展开正在播放：${track.title}`}
        className="
          flex w-full min-w-0 press items-center justify-center gap-3 rounded-control px-2 py-1.5
          text-left transition-colors duration-feedback ease-out-soft
          mouse:hover:bg-accent-wash/60
        "
        onClick={onOpenSheet}
        type="button"
      >
        <div
          className="
            grid size-11 shrink-0 place-items-center overflow-hidden rounded-thumb bg-surface-muted
            shadow-ambient
          "
        >
          {track.cover ? (
            <AssetImage alt="" className="size-full object-cover" src={track.cover} />
          ) : (
            <Disc3 aria-hidden className="size-5 text-ink-subtle" />
          )}
        </div>
        <div className="grid max-w-64 min-w-0 gap-0.5">
          <span className="truncate text-label font-medium text-ink">{track.title}</span>
          <span className="truncate text-caption text-ink-muted">
            {track.artist || '未知艺术家'}
          </span>
        </div>
      </button>

      {/* 右：循环、音量、关闭 */}
      <div className="flex items-center justify-end gap-2 justify-self-end">
        <Hint label={LOOP_LABEL[loopMode]} side="top">
          <IconButton
            className={cn(loopActive && 'bg-accent-wash text-accent-solid')}
            label={LOOP_LABEL[loopMode]}
            onClick={cycleLoopMode}
            size="sm"
            tone="ghost"
          >
            <LoopIcon aria-hidden />
          </IconButton>
        </Hint>
        <div
          className="
            hidden items-center gap-1.5
            lg:flex
          "
        >
          <IconButton
            label={muted ? '取消静音' : '静音'}
            onClick={toggleMute}
            size="sm"
            tone="ghost"
          >
            <VolumeIcon muted={muted} volume={volume} />
          </IconButton>
          <TrackSlider
            className="w-24"
            label="音量"
            maxValue={1}
            onChange={setVolume}
            step={0.02}
            value={muted ? 0 : volume}
          />
        </div>
        <Hint label="停止播放" side="top">
          <IconButton label="停止播放" onClick={stop} size="sm" tone="ghost">
            <X aria-hidden />
          </IconButton>
        </Hint>
      </div>
    </div>
  );
};
