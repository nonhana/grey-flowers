import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useRef } from 'react';

import { useIsDesktop } from '@/hooks/use-media-query';
import type { VariantProps } from '@/lib/tv';
import { cn, tv } from '@/lib/tv';

import { Button, IconButton } from './button';
import { AppDrawer } from './drawer';

const dialogPopup = tv({
  base: `
    flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-sheet bg-surface shadow-float
    transition-[transform,opacity] duration-panel ease-out-soft outline-none
    data-ending-style:translate-y-1 data-ending-style:scale-98 data-ending-style:opacity-0
    data-ending-style:duration-panel-out data-ending-style:ease-in-soft
    data-starting-style:translate-y-2 data-starting-style:scale-98 data-starting-style:opacity-0
  `,
  variants: {
    size: {
      confirm: 'max-w-110',
      form: 'max-w-120',
      picker: 'h-[min(85dvh,50rem)] max-w-140',
      editor: 'max-w-170',
    },
  },
  defaultVariants: {
    size: 'form',
  },
});

export type DialogSize = NonNullable<VariantProps<typeof dialogPopup>['size']>;

export interface AppDialogProps extends VariantProps<typeof dialogPopup> {
  bodyClassName?: string;
  busy?: boolean;
  children: ReactNode;
  description?: ReactNode;
  dismissable?: boolean;
  footer?: ReactNode;
  headerActions?: ReactNode;
  hideClose?: boolean;
  onExited?: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}

/** 响应式对话框：桌面居中四档宽度（440/480/560/680px），手机自动切为底部抽屉 */
export const AppDialog = ({
  bodyClassName,
  busy = false,
  children,
  description,
  dismissable = true,
  footer,
  headerActions,
  hideClose = false,
  onExited,
  onOpenChange,
  open,
  size,
  title,
}: AppDialogProps) => {
  const isDesktop = useIsDesktop();
  const canDismiss = dismissable && !busy;

  if (!isDesktop) {
    return (
      <AppDrawer
        bodyClassName={bodyClassName}
        busy={busy}
        description={description}
        dismissable={dismissable}
        footer={footer}
        headerActions={headerActions}
        hideClose={hideClose}
        onExited={onExited}
        onOpenChange={onOpenChange}
        open={open}
        side="bottom"
        title={title}
      >
        {children}
      </AppDrawer>
    );
  }

  return (
    <BaseDialog.Root
      disablePointerDismissal={!canDismiss}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !canDismiss) return;
        onOpenChange(nextOpen);
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onExited?.();
      }}
      open={open}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className="
            fixed inset-0 z-70 bg-scrim transition-opacity duration-state ease-out-soft
            data-ending-style:opacity-0 data-ending-style:duration-state-out
            data-ending-style:ease-in-soft
            data-starting-style:opacity-0
          "
        />
        <BaseDialog.Viewport className="fixed inset-0 z-70 grid place-items-center overflow-y-auto p-6">
          <BaseDialog.Popup className={dialogPopup({ size })}>
            <header
              className="
                flex shrink-0 items-start justify-between gap-3 border-b border-line-subtle px-6
                py-4
              "
            >
              <div className="min-w-0 flex-1">
                <BaseDialog.Title className="truncate text-title-sm font-semibold text-ink">
                  {title}
                </BaseDialog.Title>
                {description ? (
                  <BaseDialog.Description className="mt-1 text-caption text-ink-muted">
                    {description}
                  </BaseDialog.Description>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {headerActions}
                {hideClose || !canDismiss ? null : (
                  <BaseDialog.Close
                    render={
                      <IconButton label="关闭" size="sm" tone="ghost">
                        <X aria-hidden />
                      </IconButton>
                    }
                  />
                )}
              </div>
            </header>

            <div className={cn('min-h-0 flex-1 overflow-y-auto px-6 py-5', bodyClassName)}>
              {children}
            </div>

            {footer ? (
              <footer
                className="
                  flex shrink-0 items-center justify-end gap-2 border-t border-line-subtle
                  bg-surface px-6 py-4
                "
              >
                {footer}
              </footer>
            ) : null}
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
};

export interface ConfirmDialogProps {
  busy?: boolean;
  cancelLabel?: string;
  children?: ReactNode;
  confirmLabel?: string;
  description?: ReactNode;
  onConfirm: () => void;
  onExited?: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
  tone?: 'destructive' | 'primary';
}

/** 确认弹窗：默认聚焦「取消」，忙态禁止关闭 */
export const ConfirmDialog = ({
  busy = false,
  cancelLabel = '取消',
  children,
  confirmLabel = '确认',
  description,
  onConfirm,
  onExited,
  onOpenChange,
  open,
  title,
  tone = 'destructive',
}: ConfirmDialogProps) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <BaseAlertDialog.Root
      onOpenChange={(nextOpen) => {
        if (!nextOpen && busy) return;
        onOpenChange(nextOpen);
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) onExited?.();
      }}
      open={open}
    >
      <BaseAlertDialog.Portal>
        <BaseAlertDialog.Backdrop
          className="
            fixed inset-0 z-70 bg-scrim transition-opacity duration-state ease-out-soft
            data-ending-style:opacity-0 data-ending-style:duration-state-out
            data-ending-style:ease-in-soft
            data-starting-style:opacity-0
          "
        />
        <BaseAlertDialog.Viewport
          className="
            fixed inset-0 z-70 flex items-end justify-center p-0
            md:items-center md:p-6
          "
        >
          <BaseAlertDialog.Popup
            className="
              w-full rounded-t-sheet bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]
              shadow-float transition-[transform,opacity] duration-panel ease-out-soft outline-none
              data-ending-style:translate-y-2 data-ending-style:scale-98 data-ending-style:opacity-0
              data-ending-style:duration-panel-out data-ending-style:ease-in-soft
              data-starting-style:translate-y-2 data-starting-style:scale-98
              data-starting-style:opacity-0
              md:max-w-110 md:rounded-sheet md:pb-6
            "
            initialFocus={cancelRef}
          >
            <BaseAlertDialog.Title className="text-title-sm font-semibold text-ink">
              {title}
            </BaseAlertDialog.Title>
            {description ? (
              <BaseAlertDialog.Description className="mt-2 text-body text-ink-muted">
                {description}
              </BaseAlertDialog.Description>
            ) : null}
            {children ? <div className="mt-4">{children}</div> : null}
            <div className="mt-6 flex items-center justify-end gap-2">
              <BaseAlertDialog.Close
                render={
                  <Button disabled={busy} ref={cancelRef} tone="outline">
                    {cancelLabel}
                  </Button>
                }
              />
              <Button busy={busy} onClick={onConfirm} tone={tone}>
                {confirmLabel}
              </Button>
            </div>
          </BaseAlertDialog.Popup>
        </BaseAlertDialog.Viewport>
      </BaseAlertDialog.Portal>
    </BaseAlertDialog.Root>
  );
};

export { BaseDialog as Dialog };
