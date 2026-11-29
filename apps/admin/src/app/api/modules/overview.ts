import { overviewResponseSchema } from '@grey-flowers/contracts';

import type { Channel } from '../transport';

export const createOverviewApi = (channel: Channel) => ({
  get: (signal?: AbortSignal) => channel.get('/overview', overviewResponseSchema, { signal }),
});

export type OverviewApi = ReturnType<typeof createOverviewApi>;
