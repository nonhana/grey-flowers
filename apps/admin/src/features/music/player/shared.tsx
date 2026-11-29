import type { LucideIcon } from 'lucide-react';
import { Repeat, Repeat1, Shuffle, Volume1, Volume2, VolumeX } from 'lucide-react';

import type { LoopMode } from '@/store/player';

export const LOOP_LABEL: Record<LoopMode, string> = {
  all: '列表循环',
  off: '顺序播放',
  one: '单曲循环',
  shuffle: '随机播放',
};

export const LOOP_ICON: Record<LoopMode, LucideIcon> = {
  all: Repeat,
  off: Repeat,
  one: Repeat1,
  shuffle: Shuffle,
};

export const VolumeIcon = ({ muted, volume }: { muted: boolean; volume: number }) => {
  if (muted || volume === 0) return <VolumeX aria-hidden />;
  if (volume < 0.7) return <Volume1 aria-hidden />;
  return <Volume2 aria-hidden />;
};

interface QueueSlice {
  currentIndex: number;
  currentTime: number;
  loopMode: LoopMode;
  playlist: ReadonlyArray<unknown>;
  shuffleHistory: ReadonlyArray<number>;
}

export const selectHasPrev = (s: QueueSlice): boolean =>
  s.playlist.length > 0 &&
  (s.loopMode !== 'shuffle' || s.shuffleHistory.length > 0 || s.currentTime > 3);

export const selectHasNext = (s: QueueSlice): boolean =>
  s.playlist.length > 0 && (s.loopMode !== 'off' || s.currentIndex < s.playlist.length - 1);
