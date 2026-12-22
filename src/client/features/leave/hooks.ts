import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  DASHBOARD_QUERY_ROOT,
  LEAVE_REQUESTS_QUERY_ROOT,
  leaveRequestsApi,
  type LeaveListQuery,
} from './api';

export function useLeaveRequests(query: LeaveListQuery) {
  return useQuery(leaveRequestsApi.listOptions(query));
}

function invalidateLeaves(queryClient: ReturnType<typeof useQueryClient>): void {
  void queryClient.invalidateQueries({ queryKey: LEAVE_REQUESTS_QUERY_ROOT });
  void queryClient.invalidateQueries({ queryKey: DASHBOARD_QUERY_ROOT });
}

export function useCreateLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof leaveRequestsApi.create>[0]) => leaveRequestsApi.create(input),
    onSuccess: () => {
      invalidateLeaves(queryClient);
    },
  });
}

export function useApproveLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => leaveRequestsApi.approve(id),
    onSuccess: () => {
      invalidateLeaves(queryClient);
    },
  });
}

export function useRejectLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reviewNote: string | null }) =>
      leaveRequestsApi.reject(input.id, input.reviewNote),
    onSuccess: () => {
      invalidateLeaves(queryClient);
    },
  });
}

export function useCancelLeaveRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => leaveRequestsApi.cancel(id),
    onSuccess: () => {
      invalidateLeaves(queryClient);
    },
  });
}
