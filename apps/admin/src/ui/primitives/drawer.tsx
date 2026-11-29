import { Drawer as BaseDrawer } from '@base-ui/react/drawer';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

import type { VariantProps } from '@/lib/tv';
import { tv } from '@/lib/tv';

import { IconButton } from './button';

const drawer = tv({
  slots: {
    viewport: 'fixed inset-0 z-70 flex overflow-hidden',
    popup: `
      flex flex-col overflow-hidden bg-surface shadow-float transition-[transform,opacity]
      duration-drawer ease-out-soft outline-none
      data-ending-style:duration-panel-out data-ending-style:ease-in-soft
      data-swiping:transition-none
    `,
    content: 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4',
    footer: `
      flex shrink-0 items-center justify-end gap-2 border-t border-line-subtle bg-surface px-5
      py-3.5
    `,
  },
  variants: {
    side: {
      bottom: {
        viewport: 'items-end justify-center',
        popup: `
          max-h-[90dvh] w-full translate-y-(--drawer-swipe-movement-y) rounded-t-sheet
          data-ending-style:translate-y-full
          data-starting-style:translate-y-full
        `,
        footer: 'pb-[max(0.875rem,env(safe-area-inset-bottom))]',
      },
      left: {
        viewport: 'items-stretch justify-start',
        popup: `
          h-full w-[min(90vw,22rem)] translate-x-(--drawer-swipe-movement-x) rounded-r-sheet
          data-ending-style:-translate-x-full
          data-starting-style:-translate-x-full
        `,
      },
      right: {
        viewport: 'items-stretch justify-end',
        popup: `
          h-full w-[min(92vw,26rem)] translate-x-(--drawer-swipe-movement-x) rounded-l-sheet
          data-ending-style:translate-x-full
          data-starting-style:translate-x-full
        `,
      },
    },
    hasFooter: {
      true: {},
      false: {},
    },
  },
  compoundVariants: [
    {
      class: {
        content: 'pb-[max(1.25rem,env(safe-area-inset-bottom))]',
      },
      hasFooter: false,
      side: 'bottom',
    },
  ],
  defaultVariants: {
    hasFooter: false,
    side: 'bottom',
  },
});

export type DrawerSide = NonNullable<VariantProps<typeof drawer>['side']>;

const SWIPE_DIRECTION: Record<DrawerSide, 'down' | 'left' | 'right'> = {
  bottom: 'down',
  left: 'left',
  right: 'right',
};

export interface AppDrawerProps {
  bodyClassName?: string;
  busy?: boolean;
  children: ReactNode;
  description?: ReactNode;
  dismissable?: boolean;
  footer?: ReactNode;
  headerActions?: ReactNode;
  hideClose?: boolean;
  hideTitle?: boolean;
  onExited?: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  popupClassName?: string;
  side?: DrawerSide;
  title: string;
}

export const AppDrawer = ({
  bodyClassName,
  busy = false,
  children,
  description,
  dismissable = true,
  footer,
  headerActions,
  hideClose = false,
  hideTitle = false,
  onExited,
  onOpenChange,
  open,
  popupClassName,
  side = 'bottom',
  title,
}: AppDrawerProps) => {
  const canDismiss = dismissable && !busy;
  const styles = drawer({ hasFooter: Boolean(footer), side });

  return (
    <BaseDrawer.Root
      disablePointerDismissal={!canDismiss}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !canDismiss) return;
        onOpenChange(nextOpen);
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onExited?.();
      }}
      open={open}
      swipeDirection={canDismiss ? SWIPE_DIRECTION[side] : undefined}
    >
      <BaseDrawer.Portal>
        <BaseDrawer.Backdrop
          className="
            fixed inset-0 z-70 bg-scrim transition-opacity duration-state ease-out-soft
            data-ending-style:opacity-0 data-ending-style:duration-state-out
            data-ending-style:ease-in-soft
            data-starting-style:opacity-0
          "
        />
        <BaseDrawer.Viewport className={styles.viewport()}>
          <BaseDrawer.Popup className={styles.popup({ className: popupClassName })}>
            {side === 'bottom' ? (
              <div className="flex shrink-0 justify-center pt-3 pb-1">
                <span aria-hidden className="h-1 w-10 rounded-pill bg-line-strong" />
              </div>
            ) : null}

            {hideTitle ? (
              <BaseDrawer.Title className="sr-only">{title}</BaseDrawer.Title>
            ) : (
              <header
                className="
                  flex shrink-0 items-center justify-between gap-3 border-b border-line-subtle px-5
                  py-3.5
                "
              >
                <div className="min-w-0 flex-1">
                  <BaseDrawer.Title className="truncate text-title-sm font-semibold text-ink">
                    {title}
                  </BaseDrawer.Title>
                  {description ? (
                    <BaseDrawer.Description className="mt-0.5 text-caption text-ink-muted">
                      {description}
                    </BaseDrawer.Description>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  {headerActions}
                  {hideClose || !canDismiss ? null : (
                    <BaseDrawer.Close
                      render={
                        <IconButton label="关闭" size="sm" tone="ghost">
                          <X aria-hidden />
                        </IconButton>
                      }
                    />
                  )}
                </div>
              </header>
            )}

            <BaseDrawer.Content className={styles.content({ className: bodyClassName })}>
              {children}
            </BaseDrawer.Content>

            {footer ? <footer className={styles.footer()}>{footer}</footer> : null}
          </BaseDrawer.Popup>
        </BaseDrawer.Viewport>
      </BaseDrawer.Portal>
    </BaseDrawer.Root>
  );
};
