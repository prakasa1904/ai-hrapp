import { z } from 'zod';

import {
  departmentResponseSchema,
  listDepartmentsResponseSchema,
  type CreateDepartmentInput,
  type DepartmentResponse,
} from '../../../shared/contracts/department.contract';
import {
  employeeListItemSchema,
  listEmployeesResponseSchema,
} from '../../../shared/contracts/employee.contract';
import { buildQueryString, request } from './http';

const ALL_ITEMS_PAGE_SIZE = 100;

export type ReferenceEmployee = z.infer<typeof employeeListItemSchema>;

export function allDepartmentsOptions() {
  return {
    queryKey: ['departments', 'all'] as const,
    queryFn: () =>
      request(
        `/departments${buildQueryString({ page: 1, pageSize: ALL_ITEMS_PAGE_SIZE })}`,
        listDepartmentsResponseSchema,
      ).then((page) => page.items),
  };
}

export function activeEmployeesOptions(departmentId?: string) {
  return {
    queryKey: ['employees', 'active', departmentId ?? 'all'] as const,
    queryFn: () =>
      request(
        `/employees${buildQueryString({
          page: 1,
          pageSize: ALL_ITEMS_PAGE_SIZE,
          status: 'active',
          ...(departmentId === undefined ? {} : { departmentId }),
        })}`,
        listEmployeesResponseSchema,
      ).then((page) => page.items),
  };
}

export async function createDepartment(input: CreateDepartmentInput): Promise<DepartmentResponse> {
  return request('/departments', departmentResponseSchema, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });
}
