import { Link, Outlet, useMatches } from '@tanstack/react-router';
import {
  FileText,
  Flower2,
  MoreHorizontal,
  PanelLeft,
  Search,
  Send,
  Sparkles,
  SquarePen,
} from 'lucide-react';
import { useState } from 'react';

import { MusicPlayer } from '@/features/music/player/music-player';
import { cn } from '@/lib/tv';
import { usePlayerStore } from '@/store/player';
import { buttonClass, IconButton } from '@/ui/primitives/button';
import { Hint } from '@/ui/primitives/tooltip';

import { AccountMenu } from './account-menu';
import { ApiDelayControl } from './api-delay-control';
import { CommandPalette } from './command-palette';
import { ComposeMenu } from './compose-menu';
import { ConsoleRail } from './console-rail';
import { MoreSheet } from './more-sheet';

const RAIL_COLLAPSED_KEY = 'gf.admin.rail.collapsed';

const loadRailCollapsed = () => {
  try {
    return localStorage.getItem(RAIL_COLLAPSED_KEY) === '1';
  } catch {
    return false;
  }
};

const saveRailCollapsed = (collapsed: boolean) => {
  try {
    localStorage.setItem(RAIL_COLLAPSED_KEY, collapsed ? '1' : '0');
  } catch {
    // 隐私模式写失败不阻塞交互
  }
};

const TopbarMusicChip = ({ onOpen }: { onOpen: () => void }) => {
  const track = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.status === 'playing');

  if (!track) return null;

  return (
    <button
      aria-label={`正在播放：${track.title}`}
      className="
        hidden h-10 max-w-44 min-w-0 press items-center gap-2 rounded-pill bg-accent-wash px-3
        text-caption font-medium text-accent-solid transition-colors duration-feedback ease-out-soft
        xl:inline-flex
        mouse:hover:bg-accent-selected
      "
      onClick={onOpen}
      type="button"
    >
      <span aria-hidden className="flex h-3 items-end gap-0.5">
        <span
          className={cn('w-0.5 rounded-pill bg-accent-focus', isPlaying ? 'h-3 now-bar' : 'h-1.5')}
        />
        <span
          className={cn('w-0.5 rounded-pill bg-accent-focus', isPlaying ? 'h-2 now-bar' : 'h-2.5')}
        />
        <span
          className={cn('w-0.5 rounded-pill bg-accent-focus', isPlaying ? 'h-2.5 now-bar' : 'h-1')}
        />
      </span>
      <span className="truncate">{track.title}</span>
    </button>
  );
};

const mobileTabClass = `
  press flex h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-control text-micro
  font-medium text-ink-muted transition-colors duration-feedback ease-out-soft
  data-[status=active]:font-semibold data-[status=active]:text-accent-text
  [&_svg]:size-5
`;

const MobileTabBar = ({ onMore }: { onMore: () => void }) => (
  <nav
    aria-label="主导航"
    className="
      flex items-center gap-1 border-t border-line-subtle bg-surface/95 px-2 pt-1
      pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur-sm vt-bottom-bar
      md:hidden
    "
  >
    <Link activeOptions={{ exact: true }} className={mobileTabClass} to="/">
      <Sparkles aria-hidden />
      书桌
    </Link>
    <Link className={mobileTabClass} to="/articles">
      <FileText aria-hidden />
      文章
    </Link>
    <Link className={mobileTabClass} to="/activities">
      <Send aria-hidden />
      动态
    </Link>
    <button className={mobileTabClass} onClick={onMore} type="button">
      <MoreHorizontal aria-hidden />
      更多
    </button>
  </nav>
);

export const ConsoleShell = () => {
  const [railCollapsed, setRailCollapsed] = useState(loadRailCollapsed);
  const [commandOpen, setCommandOpen] = useState(false);
  const [composeOpen, setComposeOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [playerSheetOpen, setPlayerSheetOpen] = useState(false);

  const matches = useMatches();
  const isFullBleed = matches.some((match) => match.staticData.fullBleed);

  const toggleRail = () => {
    setRailCollapsed((prev) => {
      const next = !prev;
      saveRailCollapsed(next);
      return next;
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-ground">
      {isFullBleed ? null : (
        <>
          {/* 桌面固定晨光顶栏 56px：左右等宽 1fr 轨道确保中间搜索框始终全局居中 */}
          <header
            className="
              hidden h-14 shrink-0 items-center gap-4 border-b border-line-subtle bg-ground px-4
              vt-topbar
              md:grid md:grid-cols-[1fr_minmax(0,28rem)_1fr]
            "
          >
            <div className="flex min-w-0 items-center gap-2 justify-self-start">
              <Hint label={railCollapsed ? '展开侧栏' : '收起侧栏'} side="bottom">
                <IconButton
                  label={railCollapsed ? '展开侧栏' : '收起侧栏'}
                  onClick={toggleRail}
                  size="sm"
                  tone="ghost"
                >
                  <PanelLeft aria-hidden />
                </IconButton>
              </Hint>
              <Link
                className="
                  flex shrink-0 items-center gap-2 rounded-control px-1.5 py-1 text-title-sm
                  font-medium whitespace-nowrap text-accent-solid
                "
                to="/"
              >
                <Flower2 aria-hidden className="size-5 shrink-0 text-accent-brand" />
                <span>Grey Flowers</span>
              </Link>
            </div>

            <button
              aria-label="搜索文章或跳转页面"
              className="
                flex h-10 w-full press items-center gap-2.5 rounded-pill border border-line-subtle
                bg-surface px-4 text-label text-ink-subtle shadow-ambient
                transition-[border-color,color] duration-feedback ease-out-soft
                mouse:hover:border-accent-line mouse:hover:text-ink-muted
              "
              onClick={() => setCommandOpen(true)}
              type="button"
            >
              <Search aria-hidden className="size-4 shrink-0 text-accent-text" />
              <span className="min-w-0 flex-1 truncate text-left">搜索文章、跳转页面…</span>
              <kbd
                className="
                  shrink-0 rounded-badge bg-surface-muted px-1.5 py-0.5 font-mono text-micro
                  font-medium text-ink-muted
                "
              >
                ⌘K
              </kbd>
            </button>

            <div className="flex min-w-0 items-center justify-end gap-2 justify-self-end">
              <TopbarMusicChip onOpen={() => setPlayerSheetOpen(true)} />
              <Link className={buttonClass({ size: 'md', tone: 'primary' })} to="/articles/new">
                <SquarePen aria-hidden />
                <span>写文章</span>
              </Link>
              {import.meta.env.DEV ? <ApiDelayControl /> : null}
              <AccountMenu />
            </div>
          </header>

          {/* 移动端轻顶栏 */}
          <header
            className="
              flex shrink-0 items-center justify-between bg-ground px-4
              pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 vt-mobile-topbar
              md:hidden
            "
          >
            <Link
              className="flex items-center gap-2 text-title-sm font-medium text-accent-solid"
              to="/"
            >
              <Flower2 aria-hidden className="size-5 text-accent-brand" />
              <span>Grey Flowers</span>
            </Link>
            <IconButton
              label="搜索文章或页面"
              onClick={() => setCommandOpen(true)}
              size="sm"
              tone="ghost"
            >
              <Search aria-hidden />
            </IconButton>
          </header>
        </>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {isFullBleed ? null : <ConsoleRail collapsed={railCollapsed} />}
        <main className="min-h-0 min-w-0 flex-1 overflow-hidden">
          <Outlet />
        </main>
      </div>
      <MusicPlayer
        compact={isFullBleed}
        onSheetOpenChange={setPlayerSheetOpen}
        sheetOpen={playerSheetOpen}
      />
      {isFullBleed ? null : (
        <>
          <ComposeMenu onOpenChange={setComposeOpen} open={composeOpen} />
          <MobileTabBar onMore={() => setMoreOpen(true)} />
        </>
      )}

      <MoreSheet onOpenChange={setMoreOpen} open={moreOpen} />
      <CommandPalette onOpenChange={setCommandOpen} open={commandOpen} />
    </div>
  );
};
