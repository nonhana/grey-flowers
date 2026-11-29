import { Link } from '@tanstack/react-router';
import { PenLine, SquarePen } from 'lucide-react';

import { usePlayerStore } from '@/store/player';
import { Menu } from '@/ui/primitives/menu';

import { ComposeFab } from './compose-fab';

export interface ComposeMenuProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

/** 移动端悬浮新建菜单：基于 Base UI Menu，展示带清晰文字标签的胶囊入口 */
export const ComposeMenu = ({ onOpenChange, open }: ComposeMenuProps) => {
  const hasTrack = usePlayerStore((s) => s.currentTrack !== null);

  return (
    <div
      className={
        hasTrack
          ? `
            fixed right-[max(1rem,env(safe-area-inset-right))]
            bottom-[calc(8.75rem+env(safe-area-inset-bottom))] z-50
            md:hidden
          `
          : `
            fixed right-[max(1rem,env(safe-area-inset-right))]
            bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-50
            md:hidden
          `
      }
    >
      <Menu.Root onOpenChange={onOpenChange} open={open}>
        <Menu.Trigger render={<ComposeFab open={open} />} />
        <Menu.Content align="end" className="min-w-44 p-1.5" side="top" sideOffset={10}>
          <Menu.LinkItem
            render={
              <Link onClick={() => onOpenChange(false)} to="/activities/new">
                <PenLine aria-hidden className="text-accent-text" />
                <span>记一条动态</span>
              </Link>
            }
          />
          <Menu.LinkItem
            render={
              <Link onClick={() => onOpenChange(false)} to="/articles/new">
                <SquarePen aria-hidden className="text-accent-text" />
                <span>写新文章</span>
              </Link>
            }
          />
        </Menu.Content>
      </Menu.Root>
    </div>
  );
};
