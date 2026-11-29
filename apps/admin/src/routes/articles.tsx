import { createFileRoute } from '@tanstack/react-router';

import { ArticlesRouteLayout } from '@/features/articles/workspace-page';

export const Route = createFileRoute('/articles')({
  component: ArticlesRouteLayout,
});
