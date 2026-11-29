import { Plus } from 'lucide-react';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/tv';

export interface ComposeFabProps extends ComponentProps<'button'> {
  open: boolean;
}

export const ComposeFab = ({ className, open, ...rest }: ComposeFabProps) => (
  <button
    aria-label={open ? '收起新建菜单' : '新建内容'}
    className={cn(
      `
        grid size-13 press place-items-center rounded-pill bg-accent-solid text-ink-on-solid
        shadow-float transition-[background-color,scale] duration-feedback ease-out-soft
        md:hidden
        mouse:hover:bg-accent-solid-hover
      `,
      open && 'bg-accent-solid-hover',
      className,
    )}
    type="button"
    {...rest}
  >
    <Plus
      aria-hidden
      className={cn(
        'size-5 transition-transform duration-move-state ease-out-soft',
        open && 'rotate-45',
      )}
    />
  </button>
);
