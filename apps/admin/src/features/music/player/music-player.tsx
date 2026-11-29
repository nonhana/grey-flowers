import { Disc3, Loader2, Pause, Play, SkipForward, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { usePlayerStore } from '@/store/player';
import { AssetImage } from '@/ui/image';
import { IconButton } from '@/ui/primitives/button';

import { MusicFab } from './music-fab';
import { NowPlayingSheet } from './now-playing-sheet';
import { PlayerBar } from './player-bar';
import { selectHasNext } from './shared';

/** 写作台（fullBleed）内使用的极简纸白浮起播控胶囊，确保写作时音频不断流 */
const CompactPlayerPill = ({ onOpen }: { onOpen: () => void }) => {
  const track = usePlayerStore((s) => s.currentTrack);
  const status = usePlayerStore((s) => s.status);
  const hasNext = usePlayerStore(selectHasNext);
  const toggle = usePlayerStore((s) => s.toggle);
  const next = usePlayerStore((s) => s.next);
  const stop = usePlayerStore((s) => s.stop);

  if (track === null) return null;

  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';

  return (
    <div
      className="
        fixed right-4 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-40 flex items-center gap-2
        rounded-pill border border-line-subtle bg-surface/95 px-2 py-1.5 shadow-float
        backdrop-blur-sm vt-player
        md:bottom-4
      "
    >
      <button
        aria-label={`展开正在播放：${track.title}`}
        className="flex min-w-0 items-center gap-2 text-left"
        onClick={onOpen}
        type="button"
      >
        <span
          className="
            grid size-8 shrink-0 place-items-center overflow-hidden rounded-pill bg-surface-muted
          "
        >
          {track.cover ? (
            <AssetImage alt="" className="size-full object-cover" src={track.cover} />
          ) : (
            <Disc3 aria-hidden className="size-4 text-ink-subtle" />
          )}
        </span>
        <span
          className="
            hidden max-w-32 truncate text-caption font-medium text-ink
            sm:inline
          "
        >
          {track.title}
        </span>
      </button>

      <IconButton label={isPlaying ? '暂停' : '播放'} onClick={toggle} size="sm" tone="primary">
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

      <IconButton label="停止播放" onClick={stop} size="sm" tone="ghost">
        <X aria-hidden />
      </IconButton>
    </div>
  );
};

export interface MusicPlayerProps {
  compact?: boolean;
  onSheetOpenChange?: (open: boolean) => void;
  sheetOpen?: boolean;
}

/** 播放器常驻 ConsoleShell 根部跨路由不中断；fullBleed 写作台切换为极简浮起胶囊 */
export const MusicPlayer = ({
  compact = false,
  onSheetOpenChange,
  sheetOpen = false,
}: MusicPlayerProps) => {
  const [localOpen, setLocalOpen] = useState(false);
  const currentTrackId = usePlayerStore((s) => s.currentTrack?.id ?? null);

  // 外部系统同步：播放队列被外部停止清空时重置面板展开状态，避免下次起播误弹窗
  useEffect(
    () =>
      usePlayerStore.subscribe((state, prevState) => {
        if (prevState.currentTrack !== null && state.currentTrack === null) {
          setLocalOpen(false);
          onSheetOpenChange?.(false);
        }
      }),
    [onSheetOpenChange],
  );

  const isOpen = currentTrackId !== null && (sheetOpen || localOpen);

  const openNowPlaying = () => {
    if (currentTrackId !== null) {
      setLocalOpen(true);
      onSheetOpenChange?.(true);
    }
  };

  const handleSheetOpenChange = (open: boolean) => {
    if (!open) setLocalOpen(false);
    onSheetOpenChange?.(open);
  };

  return (
    <>
      {compact ? (
        <CompactPlayerPill onOpen={openNowPlaying} />
      ) : (
        <>
          <PlayerBar onOpenSheet={openNowPlaying} />
          <MusicFab onOpen={openNowPlaying} />
        </>
      )}
      <NowPlayingSheet onOpenChange={handleSheetOpenChange} open={isOpen} />
    </>
  );
};
