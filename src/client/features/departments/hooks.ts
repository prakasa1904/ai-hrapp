import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { UpdateDepartmentInput } from '../../../shared/contracts/department.contract';

import { allDepartmentsOptions, createDepartment } from '../../shared/lib/reference-api';

import { DEPARTMENTS_QUERY_ROOT, DASHBOARD_QUERY_ROOT, EMPLOYEES_QUERY_ROOT, departmentsApi } from './api';

export function useAllDepartments() {
  return useQuery(allDepartmentsOptions());
}

export function useUpdateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; patch: UpdateDepartmentInput }) => departmentsApi.update(input.id, input.patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_QUERY_ROOT });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_ROOT });
    },
  });
}

export function useCreateDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof createDepartment>[0]) => createDepartment(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_QUERY_ROOT });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_ROOT });
      void queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_ROOT });
    },
  });
}

export function useDeleteDepartment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => departmentsApi.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: DEPARTMENTS_QUERY_ROOT });
      void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_ROOT });
      void queryClient.invalidateQueries({ queryKey: EMPLOYEES_QUERY_ROOT });
    },
  });
}
