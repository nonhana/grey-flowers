import { randomUUID } from 'node:crypto';

import type { MiddlewareHandler } from 'hono';

import type { ApiEnvironment } from '../context';

export const requestId = (): MiddlewareHandler<ApiEnvironment> => async (context, next) => {
  const id = randomUUID();
  context.set('requestId', id);
  context.header('X-Request-Id', id);
  await next();
};
