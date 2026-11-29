import { Popover as BasePopover } from '@base-ui/react/popover';
import type { ComponentProps, ReactNode } from 'react';

import { cn } from '@/lib/tv';

interface PopoverContentProps extends Omit<ComponentProps<typeof BasePopover.Popup>, 'children'> {
  align?: ComponentProps<typeof BasePopover.Positioner>['align'];
  children: ReactNode;
  positionerClassName?: string;
  side?: ComponentProps<typeof BasePopover.Positioner>['side'];
  sideOffset?: number;
}

const PopoverContent = ({
  align = 'end',
  children,
  className,
  positionerClassName,
  side = 'bottom',
  sideOffset = 8,
  ...rest
}: PopoverContentProps) => (
  <BasePopover.Portal>
    <BasePopover.Positioner
      align={align}
      className={cn('z-80', positionerClassName)}
      side={side}
      sideOffset={sideOffset}
    >
      <BasePopover.Popup
        className={cn(
          `
            origin-(--transform-origin) rounded-panel border border-line-subtle bg-surface p-4
            shadow-float transition-[transform,opacity] duration-state ease-out-soft outline-none
            data-ending-style:scale-98 data-ending-style:opacity-0
            data-ending-style:duration-state-out data-ending-style:ease-in-soft
            data-starting-style:scale-98 data-starting-style:opacity-0
          `,
          className,
        )}
        {...rest}
      >
        {children}
      </BasePopover.Popup>
    </BasePopover.Positioner>
  </BasePopover.Portal>
);

export const Popover = {
  Close: BasePopover.Close,
  Content: PopoverContent,
  Description: BasePopover.Description,
  Portal: BasePopover.Portal,
  Positioner: BasePopover.Positioner,
  Root: BasePopover.Root,
  Title: BasePopover.Title,
  Trigger: BasePopover.Trigger,
};
