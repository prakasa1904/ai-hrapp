import { z } from 'zod';

import {
  createEmployeeSchema,
  employeeListItemSchema,
  employeeResponseSchema,
  listEmployeesResponseSchema,
  updateEmployeeSchema,
  type CreateEmployeeInput,
  type EmployeeResponse,
  type ListEmployeesQuery,
  type UpdateEmployeeInput,
} from '../../../shared/contracts/employee.contract';
import { listLeaveRequestsResponseSchema } from '../../../shared/contracts/leave-request.contract';
import type { LeaveRequestResponse } from '../../../shared/contracts/leave-request.contract';

import { buildQueryString, request } from '../../shared/lib/http';

export const EMPLOYEES_QUERY_ROOT = ['employees'] as const;
export const DEPARTMENTS_QUERY_ROOT = ['departments'] as const;
export const DASHBOARD_QUERY_ROOT = ['dashboard'] as const;
export const LEAVE_REQUESTS_QUERY_ROOT = ['leave-requests'] as const;

export type EmployeeListItem = z.infer<typeof employeeListItemSchema>;
export type LeaveHistoryItem = LeaveRequestResponse;

function listQueryString(query: ListEmployeesQuery): string {
  return buildQueryString({
    page: query.page,
    pageSize: query.pageSize,
    sort: query.sort,
    order: query.order,
    ...(query.search === undefined ? {} : { search: query.search }),
    ...(query.departmentId === undefined ? {} : { departmentId: query.departmentId }),
    ...(query.status === undefined ? {} : { status: query.status }),
    ...(query.employmentType === undefined ? {} : { employmentType: query.employmentType }),
  });
}

export const employeesApi = {
  listOptions(query: ListEmployeesQuery) {
    return {
      queryKey: ['employees', 'list', query] as const,
      queryFn: () => request(`/employees${listQueryString(query)}`, listEmployeesResponseSchema),
    };
  },

  detailOptions(id: string) {
    return {
      queryKey: ['employees', 'detail', id] as const,
      queryFn: () => request(`/employees/${id}`, employeeResponseSchema),
    };
  },

  leaveHistoryOptions(employeeId: string) {
    return {
      queryKey: ['leave-requests', 'for-employee', employeeId] as const,
      queryFn: () =>
        request(
          `/leave-requests${buildQueryString({ page: 1, pageSize: 100, employeeId })}`,
          listLeaveRequestsResponseSchema,
        ).then((page) => page.items),
    };
  },

  async create(input: CreateEmployeeInput): Promise<EmployeeResponse> {
    return request('/employees', employeeResponseSchema, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(createEmployeeSchema.parse(input)),
    });
  },

  async update(id: string, input: UpdateEmployeeInput): Promise<EmployeeResponse> {
    return request(`/employees/${id}`, employeeResponseSchema, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(updateEmployeeSchema.parse(input)),
    });
  },

  async terminate(id: string): Promise<EmployeeListItem> {
    return request(`/employees/${id}/terminate`, employeeListItemSchema, {
      method: 'POST',
    });
  },
};
