import type { ApiErrorCode } from '@grey-flowers/contracts';
import { toast } from 'sonner';

import type { CodeMessage } from './error-message';
import { apiErrorMessage } from './error-message';

export const toastError = (error: unknown, byCode?: Partial<Record<ApiErrorCode, CodeMessage>>) =>
  toast.error(apiErrorMessage(error, byCode));
