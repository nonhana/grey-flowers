import type { Principal } from '@grey-flowers/contracts';
import type { MiddlewareHandler } from 'hono';

import type { ApiEnvironment } from '../context';
import { ApiError } from '../errors';

export const requireRole =
  (role: Principal['role']): MiddlewareHandler<ApiEnvironment> =>
  async (context, next) => {
    if (context.get('principal').role !== role) throw new ApiError('AUTH_FORBIDDEN');

    await next();
  };
