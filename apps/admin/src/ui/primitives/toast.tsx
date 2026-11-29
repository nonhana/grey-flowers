import { Toast as BaseToast } from '@base-ui/react/toast';
import { AlertTriangle, CheckCircle2, Info, OctagonAlert, X } from 'lucide-react';
import type { ReactNode } from 'react';

import type { ToastData, ToastTone } from '@/lib/toast';
import { toastManager } from '@/lib/toast';

const ToneIcon = ({ tone }: { tone: ToastTone }) => {
  switch (tone) {
    case 'success':
      return <CheckCircle2 aria-hidden className="size-4 shrink-0 text-accent-text" />;
    case 'error':
      return <OctagonAlert aria-hidden className="size-4 shrink-0 text-danger-ink" />;
    case 'warn':
      return <AlertTriangle aria-hidden className="size-4 shrink-0 text-warn-ink" />;
    case 'neutral':
      return <Info aria-hidden className="size-4 shrink-0 text-accent-text" />;
    default:
      return tone satisfies never;
  }
};

const ToastList = () => {
  const { toasts } = BaseToast.useToastManager<ToastData>();

  return (
    <>
      {toasts.map((item) => {
        const tone = item.data?.tone ?? 'neutral';
        const action = item.data?.action;

        return (
          <BaseToast.Root
            className="
              pointer-events-auto flex min-h-11 w-full max-w-100 items-center gap-2.5 rounded-panel
              border border-line-subtle bg-surface px-4 py-2.5 text-ink shadow-float
              transition-[transform,opacity] duration-state ease-out-soft
              data-ending-style:translate-y-2 data-ending-style:opacity-0
              data-ending-style:duration-state-out data-ending-style:ease-in-soft
              data-limited:opacity-0
              data-starting-style:translate-y-3 data-starting-style:opacity-0
            "
            key={item.id}
            swipeDirection={['down', 'right']}
            toast={item}
          >
            <ToneIcon tone={tone} />
            <BaseToast.Content className="min-w-0 flex-1">
              <BaseToast.Title className="text-label font-medium text-ink" />
              {item.description ? (
                <BaseToast.Description className="mt-0.5 text-caption text-ink-muted" />
              ) : null}
            </BaseToast.Content>
            {action ? (
              <BaseToast.Action
                className="
                  shrink-0 press rounded-pill px-2.5 py-1 text-label font-semibold text-accent-text
                  transition-colors duration-feedback ease-out-soft
                  mouse:hover:bg-accent-wash mouse:hover:text-accent-solid-hover
                "
                onClick={() => {
                  action.onClick();
                  toastManager.close(item.id);
                }}
              >
                {action.label}
              </BaseToast.Action>
            ) : null}
            <BaseToast.Close
              aria-label="关闭提示"
              className="
                -mr-1 inline-flex size-7 shrink-0 press items-center justify-center rounded-pill
                text-ink-subtle transition-colors duration-feedback ease-out-soft
                mouse:hover:bg-surface-muted mouse:hover:text-ink
              "
            >
              <X aria-hidden className="size-3.5" />
            </BaseToast.Close>
          </BaseToast.Root>
        );
      })}
    </>
  );
};

export const ToastProvider = ({ children }: { children: ReactNode }) => (
  <BaseToast.Provider limit={3} timeout={4000} toastManager={toastManager}>
    {children}
    <BaseToast.Portal>
      <BaseToast.Viewport
        className="
          pointer-events-none fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-90
          flex flex-col items-center gap-2 outline-none
          md:inset-x-auto md:bottom-6 md:left-1/2 md:w-100 md:-translate-x-1/2
        "
      >
        <ToastList />
      </BaseToast.Viewport>
    </BaseToast.Portal>
  </BaseToast.Provider>
);
