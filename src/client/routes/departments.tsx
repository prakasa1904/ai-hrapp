import { createFileRoute } from '@tanstack/react-router';

import { DepartmentsPage } from '../features/departments/page';

export const Route = createFileRoute('/departments')({
  component: DepartmentsPage,
});
