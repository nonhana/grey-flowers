import { queryOptions } from '@tanstack/react-query';

import { apiClient } from '@/app/api/index';

import { overviewRoot } from '../roots';

export const overviewKeys = {
  counts: [...overviewRoot, 'counts'] as const,
};

export const overviewCountsOptions = () =>
  queryOptions({
    queryKey: overviewKeys.counts,
    queryFn: ({ signal }) => apiClient.overview.get(signal),
  });
