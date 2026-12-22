import { z } from 'zod';

import {
  departmentResponseSchema,
  updateDepartmentSchema,
  type DepartmentResponse,
  type UpdateDepartmentInput,
} from '../../../shared/contracts/department.contract';

import { request } from '../../shared/lib/http';

export const DEPARTMENTS_QUERY_ROOT = ['departments'] as const;
export const DASHBOARD_QUERY_ROOT = ['dashboard'] as const;
export const EMPLOYEES_QUERY_ROOT = ['employees'] as const;

export const departmentsApi = {
  async update(id: string, input: UpdateDepartmentInput): Promise<DepartmentResponse> {
    return request(`/departments/${id}`, departmentResponseSchema, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(updateDepartmentSchema.parse(input)),
    });
  },

  async delete(id: string): Promise<void> {
    await request(`/departments/${id}`, z.null(), { method: 'DELETE' });
  },
};
