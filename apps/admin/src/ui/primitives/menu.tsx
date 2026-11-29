import { Menu as BaseMenu } from '@base-ui/react/menu';
import type { ComponentProps, ReactNode } from 'react';

import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

interface MenuContentProps extends Omit<ComponentProps<typeof BaseMenu.Popup>, 'children'> {
  align?: ComponentProps<typeof BaseMenu.Positioner>['align'];
  children: ReactNode;
  side?: ComponentProps<typeof BaseMenu.Positioner>['side'];
  sideOffset?: number;
}

const MenuContent = ({
  align = 'end',
  children,
  className,
  side = 'bottom',
  sideOffset = 6,
  ...rest
}: MenuContentProps) => (
  <BaseMenu.Portal>
    <BaseMenu.Positioner align={align} className="z-80" side={side} sideOffset={sideOffset}>
      <BaseMenu.Popup
        className={cn(
          `
            min-w-44 origin-(--transform-origin) rounded-panel border border-line-subtle bg-surface
            p-1 shadow-float transition-[transform,opacity] duration-state ease-out-soft
            outline-none
            data-ending-style:scale-98 data-ending-style:opacity-0
            data-ending-style:duration-state-out data-ending-style:ease-in-soft
            data-starting-style:scale-98 data-starting-style:opacity-0
          `,
          className,
        )}
        {...rest}
      >
        {children}
      </BaseMenu.Popup>
    </BaseMenu.Positioner>
  </BaseMenu.Portal>
);

const menuItem = tv({
  base: `
    flex w-full cursor-pointer items-center gap-2.5 rounded-control px-3 py-2 text-left text-label
    text-ink transition-colors duration-feedback ease-out-soft outline-none select-none
    data-disabled:cursor-not-allowed data-disabled:opacity-45
    data-highlighted:bg-accent-wash data-highlighted:text-accent-solid
    [&_svg]:size-4 [&_svg]:shrink-0
  `,
  variants: {
    tone: {
      default: '',
      danger: `
        text-danger-ink
        data-highlighted:bg-danger-wash data-highlighted:text-danger-ink
      `,
    },
  },
  defaultVariants: {
    tone: 'default',
  },
});

interface MenuItemProps
  extends Omit<ComponentProps<typeof BaseMenu.Item>, 'className'>, VariantProps<typeof menuItem> {
  className?: string;
}

const MenuItem = ({ className, tone, ...rest }: MenuItemProps) => (
  <BaseMenu.Item className={menuItem({ className, tone })} {...rest} />
);

interface MenuLinkItemProps extends Omit<ComponentProps<typeof BaseMenu.LinkItem>, 'className'> {
  className?: string;
}

const MenuLinkItem = ({ className, ...rest }: MenuLinkItemProps) => (
  <BaseMenu.LinkItem className={menuItem({ className })} {...rest} />
);

const MenuGroupLabel = ({ className, ...rest }: ComponentProps<typeof BaseMenu.GroupLabel>) => (
  <BaseMenu.GroupLabel
    className={cn('px-3 pt-2 pb-1 text-micro font-medium text-ink-subtle', className)}
    {...rest}
  />
);

const MenuSeparator = ({ className, ...rest }: ComponentProps<typeof BaseMenu.Separator>) => (
  <BaseMenu.Separator className={cn('my-1 h-px bg-line-subtle', className)} {...rest} />
);

export const Menu = {
  Content: MenuContent,
  Group: BaseMenu.Group,
  GroupLabel: MenuGroupLabel,
  Item: MenuItem,
  LinkItem: MenuLinkItem,
  Root: BaseMenu.Root,
  Separator: MenuSeparator,
  Trigger: BaseMenu.Trigger,
};
