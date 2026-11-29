import { Link } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';

import { useAuth } from '@/store/auth';
import { Button } from '@/ui/primitives/button';
import { AppDrawer } from '@/ui/primitives/drawer';

import { ApiDelayControl } from './api-delay-control';
import { NAV_SECTIONS, navRowClass } from './console-rail';

export interface MoreSheetProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

const SECONDARY_SECTIONS = NAV_SECTIONS.slice(1);

/** 移动端「更多」抽屉：补齐素材与互动、花园整理全部 8 个次级页面及账号退出 */
export const MoreSheet = ({ onOpenChange, open }: MoreSheetProps) => {
  const { isSigningOut, signOut, state } = useAuth();
  const username = state.status === 'authenticated' ? state.principal.username : '';

  return (
    <AppDrawer onOpenChange={onOpenChange} open={open} side="bottom" title="更多页面">
      <div className="grid gap-5">
        {SECONDARY_SECTIONS.map((section) => (
          <div className="grid gap-1" key={section.title}>
            <p className="px-3 text-micro font-medium text-ink-subtle">{section.title}</p>
            <div className="grid grid-cols-2 gap-1">
              {section.items.map((item) => (
                <Link
                  className={navRowClass}
                  key={item.path}
                  onClick={() => onOpenChange(false)}
                  to={item.path}
                >
                  <item.icon aria-hidden />
                  <span className="truncate">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}

        <div className="flex items-center justify-between gap-3 border-t border-line-subtle pt-4">
          <span className="min-w-0 truncate font-mono text-caption text-ink-muted">{username}</span>
          <div className="flex shrink-0 items-center gap-2">
            {import.meta.env.DEV ? <ApiDelayControl /> : null}
            <Button
              busy={isSigningOut}
              icon={<LogOut aria-hidden />}
              onClick={() => void signOut()}
              size="sm"
              tone="outline"
            >
              退出登录
            </Button>
          </div>
        </div>
      </div>
    </AppDrawer>
  );
};
