import { createFileRoute } from '@tanstack/react-router';

import { DeskPage } from '@/features/desk/desk-page';
import { RoutePending } from '@/ui/route-pending';

export const Route = createFileRoute('/')({
  component: DeskPage,
  pendingComponent: RoutePending,
});
