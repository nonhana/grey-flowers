import { Toolbar as BaseToolbar } from '@base-ui/react/toolbar';
import type { ComponentProps } from 'react';

import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

const ToolbarRoot = ({ className, ...rest }: ComponentProps<typeof BaseToolbar.Root>) => (
  <BaseToolbar.Root
    className={cn(
      `
        inline-flex items-center gap-0.5 rounded-pill border border-line-subtle bg-surface p-1
        shadow-float
      `,
      className,
    )}
    {...rest}
  />
);

const ToolbarGroup = ({ className, ...rest }: ComponentProps<typeof BaseToolbar.Group>) => (
  <BaseToolbar.Group className={cn('inline-flex items-center gap-0.5', className)} {...rest} />
);

const toolbarButton = tv({
  base: `
    inline-flex size-8 press items-center justify-center rounded-pill text-ink-secondary
    transition-colors duration-feedback ease-out-soft
    disabled:cursor-not-allowed disabled:opacity-45
    mouse:hover:not-disabled:bg-accent-wash mouse:hover:not-disabled:text-accent-solid
    [&_svg]:size-4
  `,
  variants: {
    active: {
      true: 'bg-accent-selected text-accent-solid-hover',
    },
  },
  defaultVariants: {
    active: false,
  },
});

interface ToolbarButtonProps
  extends
    Omit<ComponentProps<typeof BaseToolbar.Button>, 'className'>,
    VariantProps<typeof toolbarButton> {
  className?: string;
}

const ToolbarButton = ({ active = false, className, ...rest }: ToolbarButtonProps) => (
  <BaseToolbar.Button
    aria-pressed={active || undefined}
    className={toolbarButton({ active, className })}
    {...rest}
  />
);

const ToolbarSeparator = ({ className, ...rest }: ComponentProps<typeof BaseToolbar.Separator>) => (
  <BaseToolbar.Separator className={cn('mx-1 h-4 w-px bg-line', className)} {...rest} />
);

export const Toolbar = {
  Button: ToolbarButton,
  Group: ToolbarGroup,
  Link: BaseToolbar.Link,
  Root: ToolbarRoot,
  Separator: ToolbarSeparator,
};
