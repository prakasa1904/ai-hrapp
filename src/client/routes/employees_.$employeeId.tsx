import { createFileRoute } from '@tanstack/react-router';

import { EmployeeDetailPage } from '../features/employees/detail';

export const Route = createFileRoute('/employees_/$employeeId')({
  component: function EmployeeDetailRoute() {
    const { employeeId } = Route.useParams();
    return <EmployeeDetailPage employeeId={employeeId} />;
  },
});
