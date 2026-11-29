import { LogOut } from 'lucide-react';
import { useState } from 'react';

import { useAuth } from '@/store/auth';
import { AssetImage } from '@/ui/image';
import { Button } from '@/ui/primitives/button';
import { Popover } from '@/ui/primitives/popover';

export const AccountMenu = () => {
  const { isSigningOut, signOut, state } = useAuth();
  const [open, setOpen] = useState(false);

  const principal = state.status === 'authenticated' ? state.principal : null;
  if (!principal) return null;

  const initial = (principal.username.trim().charAt(0) || 'H').toUpperCase();

  return (
    <Popover.Root onOpenChange={setOpen} open={open}>
      <Popover.Trigger
        aria-label="账号菜单"
        className="
          inline-flex h-10 press items-center gap-2 rounded-pill border border-line bg-surface
          pr-3.5 pl-1.5 text-label font-medium text-ink shadow-ambient transition-colors
          duration-feedback ease-out-soft
          mouse:hover:border-accent-line mouse:hover:bg-accent-wash mouse:hover:text-accent-solid
        "
      >
        <span
          aria-hidden
          className="
            grid size-7 shrink-0 place-items-center overflow-hidden rounded-pill bg-accent-selected
            text-caption font-semibold text-accent-solid-hover
          "
        >
          {principal.avatar ? (
            <AssetImage alt="" className="size-full object-cover" src={principal.avatar} />
          ) : (
            initial
          )}
        </span>
        <span className="max-w-28 truncate">{principal.username}</span>
      </Popover.Trigger>
      <Popover.Content align="end" className="grid w-60 gap-3 p-3.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden
            className="
              grid size-9 shrink-0 place-items-center overflow-hidden rounded-pill bg-accent-wash
              text-label font-semibold text-accent-solid
            "
          >
            {principal.avatar ? (
              <AssetImage alt="" className="size-full object-cover" src={principal.avatar} />
            ) : (
              initial
            )}
          </span>
          <div className="min-w-0">
            <p className="truncate text-label font-semibold text-ink">{principal.username}</p>
            <p className="truncate font-mono text-micro text-ink-subtle">{principal.email}</p>
          </div>
        </div>
        <div className="border-t border-line-subtle pt-2.5">
          <Button
            busy={isSigningOut}
            className="
              w-full justify-start text-danger-ink
              mouse:hover:bg-danger-wash mouse:hover:text-danger-ink
            "
            icon={<LogOut aria-hidden />}
            onClick={() => void signOut()}
            size="sm"
            tone="ghost"
          >
            退出登录
          </Button>
        </div>
      </Popover.Content>
    </Popover.Root>
  );
};
