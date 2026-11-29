import { useShallow } from 'zustand/react/shallow';

import { formatDuration } from '@/lib/format';
import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';

import { TrackSlider } from './track-slider';

/** 高频 timeupdate 订阅隔离在进度子组件内，避免整条播放器随之重渲染 */
export const TimeReadout = ({ className }: { className?: string }) => {
  const { currentTime, duration } = usePlayerStore(
    useShallow((s) => ({ currentTime: s.currentTime, duration: s.duration })),
  );
  const value = Math.min(currentTime, duration);

  return (
    <span className={cn('font-mono text-caption text-ink-subtle tabular-nums', className)}>
      {formatDuration(value)} / {formatDuration(duration)}
    </span>
  );
};

export const MiniProgressLine = () => {
  const { currentTime, duration } = usePlayerStore(
    useShallow((s) => ({ currentTime: s.currentTime, duration: s.duration })),
  );
  const ratio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  return (
    <div aria-hidden className="h-0.5 w-full overflow-hidden bg-line-subtle">
      <div
        className="h-full bg-accent-focus transition-[width] duration-move-feedback ease-out-soft"
        style={{ width: `${ratio * 100}%` }}
      />
    </div>
  );
};

export const SeekRow = ({
  className,
  layout = 'stack',
}: {
  className?: string;
  layout?: 'edge' | 'stack';
}) => {
  const { currentTime, duration } = usePlayerStore(
    useShallow((s) => ({ currentTime: s.currentTime, duration: s.duration })),
  );
  const seek = usePlayerStore((s) => s.seek);
  const value = Math.min(currentTime, duration);

  if (layout === 'edge') {
    return (
      <div className={cn('absolute inset-x-0 -top-2 z-10', className)}>
        <TrackSlider
          label="播放进度"
          maxValue={duration}
          onChange={seek}
          value={value}
          variant="progress"
        />
      </div>
    );
  }

  return (
    <div className={cn('grid gap-1', className)}>
      <TrackSlider label="播放进度" maxValue={duration} onChange={seek} value={value} />
      <div className="flex justify-between font-mono text-caption text-ink-subtle tabular-nums">
        <span>{formatDuration(value)}</span>
        <span>{formatDuration(duration)}</span>
      </div>
    </div>
  );
};
