import { Disc3, Loader2, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';

import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { Button, IconButton } from '@/ui/primitives/button';
import { AppDialog } from '@/ui/primitives/dialog';

import { SeekRow } from './seek-row';
import { LOOP_ICON, LOOP_LABEL, selectHasNext, selectHasPrev, VolumeIcon } from './shared';
import { TrackSlider } from './track-slider';

export const NowPlayingSheet = ({
  onOpenChange,
  open,
}: {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) => {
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

  const LoopIcon = LOOP_ICON[loopMode];
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';

  return (
    <AppDialog onOpenChange={onOpenChange} open={open} size="form" title="正在播放">
      {track ? (
        <div className="mx-auto grid max-w-96 gap-6 py-2">
          <div
            className="
              mx-auto grid aspect-square w-full max-w-72 place-items-center overflow-hidden
              rounded-panel bg-surface-muted shadow-ambient
            "
          >
            {track.cover ? (
              <AssetImage alt="" className="size-full object-cover" src={track.cover} />
            ) : (
              <Disc3 aria-hidden className="size-12 text-ink-subtle" />
            )}
          </div>

          <div className="grid gap-1 text-center">
            <p className="truncate text-title font-semibold text-ink">{track.title}</p>
            <p className="truncate text-body text-ink-muted">
              {[track.artist, track.album].filter(Boolean).join(' · ') || '未知艺术家'}
            </p>
          </div>

          <SeekRow layout="stack" />

          <div className="flex items-center justify-center gap-4">
            <IconButton disabled={!hasPrev} label="上一首" onClick={prev} size="md" tone="ghost">
              <SkipBack aria-hidden />
            </IconButton>
            <IconButton
              label={isPlaying ? '暂停' : '播放'}
              onClick={toggle}
              size="lg"
              tone="primary"
            >
              {isLoading ? (
                <Loader2 aria-hidden className="spin-loop" />
              ) : isPlaying ? (
                <Pause aria-hidden />
              ) : (
                <Play aria-hidden />
              )}
            </IconButton>
            <IconButton disabled={!hasNext} label="下一首" onClick={next} size="md" tone="ghost">
              <SkipForward aria-hidden />
            </IconButton>
          </div>

          <div
            className="
              flex items-center justify-center gap-3 rounded-panel border border-line-subtle
              bg-surface-subtle px-3 py-2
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
              className="max-w-44 flex-1"
              label="音量"
              maxValue={1}
              onChange={setVolume}
              step={0.02}
              value={muted ? 0 : volume}
            />
            <IconButton
              className={cn(loopMode !== 'off' && 'bg-accent-wash text-accent-solid')}
              label={LOOP_LABEL[loopMode]}
              onClick={cycleLoopMode}
              size="sm"
              tone="ghost"
            >
              <LoopIcon aria-hidden />
            </IconButton>
          </div>

          <Button
            className="w-full"
            icon={<X aria-hidden />}
            onClick={() => {
              onOpenChange(false);
              stop();
            }}
            tone="outline"
          >
            停止播放
          </Button>
        </div>
      ) : null}
    </AppDialog>
  );
};
