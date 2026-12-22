import { createFileRoute } from '@tanstack/react-router';

import { DashboardPage } from '../features/dashboard/page';

export const Route = createFileRoute('/')({
  component: DashboardPage,
});
