import { createFileRoute } from '@tanstack/react-router';

import { RoutePending } from '@/ui/route-pending';

const EmptyRouteOutlet = () => null;

export const Route = createFileRoute('/articles/$articleId')({
  staticData: { fullBleed: true },
  component: EmptyRouteOutlet,
  pendingComponent: RoutePending,
});
