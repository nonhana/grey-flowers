import { Toast } from '@base-ui/react/toast';
import type { ApiErrorCode } from '@grey-flowers/contracts';

import type { CodeMessage } from './error-message';
import { apiErrorMessage } from './error-message';

export type ToastTone = 'error' | 'neutral' | 'success' | 'warn';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  action?: ToastAction;
  description?: string;
  duration?: number;
  id?: string;
}

export interface ToastData {
  action?: ToastAction;
  tone: ToastTone;
}

export const toastManager = Toast.createToastManager<ToastData>();

const DEFAULT_TIMEOUT: Record<ToastTone, number> = {
  error: 6000,
  neutral: 4000,
  success: 4000,
  warn: 5000,
};

const toBaseTimeout = (duration: number | undefined, tone: ToastTone) => {
  if (duration === undefined) return DEFAULT_TIMEOUT[tone];
  return Number.isFinite(duration) ? duration : 0;
};

const pushToast = (tone: ToastTone, title: string, options?: ToastOptions) =>
  toastManager.add({
    data: { action: options?.action, tone },
    description: options?.description,
    id: options?.id,
    priority: tone === 'error' ? 'high' : 'low',
    timeout: toBaseTimeout(options?.duration, tone),
    title,
    type: tone,
  });

export const toast = Object.assign(
  (title: string, options?: ToastOptions) => pushToast('neutral', title, options),
  {
    dismiss: (id?: string) => toastManager.close(id),
    error: (title: string, options?: ToastOptions) => pushToast('error', title, options),
    info: (title: string, options?: ToastOptions) => pushToast('neutral', title, options),
    success: (title: string, options?: ToastOptions) => pushToast('success', title, options),
    warn: (title: string, options?: ToastOptions) => pushToast('warn', title, options),
  },
);

export const toastError = (error: unknown, byCode?: Partial<Record<ApiErrorCode, CodeMessage>>) =>
  toast.error(apiErrorMessage(error, byCode));
