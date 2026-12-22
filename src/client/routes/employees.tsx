import { createFileRoute } from '@tanstack/react-router';

import { listEmployeesQuerySchema } from '../../shared/contracts/employee.contract';

import { EmployeesPage } from '../features/employees/page';

export const Route = createFileRoute('/employees')({
  validateSearch: listEmployeesQuerySchema,
  component: EmployeesPage,
});
