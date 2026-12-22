import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';

import { allDepartmentsOptions, activeEmployeesOptions } from '../../shared/lib/reference-api';
import type { ListEmployeesQuery } from '../../../shared/contracts/employee.contract';

import {
  DASHBOARD_QUERY_ROOT,
  DEPARTMENTS_QUERY_ROOT,
  EMPLOYEES_QUERY_ROOT,
  LEAVE_REQUESTS_QUERY_ROOT,
  employeesApi,
} from './api';

export function invalidateHubQueries(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_ROOT });
  void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_QUERY_ROOT });
  void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_ROOT });
  void queryClient.invalidateQueries({ queryKey: LEAVE_REQUESTS_QUERY_ROOT });
}

export function useEmployees(query: ListEmployeesQuery) {
  return useQuery(employeesApi.listOptions(query));
}

export function useEmployee(id: string) {
  return useQuery(employeesApi.detailOptions(id));
}

export function useLeaveHistory(employeeId: string) {
  return useQuery(employeesApi.leaveHistoryOptions(employeeId));
}

export function useAllDepartments() {
  return useQuery(allDepartmentsOptions());
}

export function useDepartmentActiveEmployees(departmentId?: string) {
  return useQuery(activeEmployeesOptions(departmentId));
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof employeesApi.create>[0]) => employeesApi.create(input),
    onSuccess: () => {
      invalidateHubQueries(queryClient);
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; patch: Parameters<typeof employeesApi.update>[1] }) =>
      employeesApi.update(input.id, input.patch),
    onSuccess: () => {
      invalidateHubQueries(queryClient);
    },
  });
}

export function useTerminateEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => employeesApi.terminate(id),
    onSuccess: () => {
      invalidateHubQueries(queryClient);
    },
  });
}
