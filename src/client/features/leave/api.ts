import {
  createLeaveRequestSchema,
  leaveRequestResponseSchema,
  listLeaveRequestsResponseSchema,
  rejectLeaveRequestSchema,
  type CreateLeaveRequestInput,
  type LeaveRequestResponse,
} from '../../../shared/contracts/leave-request.contract';

import { buildQueryString, request } from '../../shared/lib/http';

export const LEAVE_REQUESTS_QUERY_ROOT = ['leave-requests'] as const;
export const DASHBOARD_QUERY_ROOT = ['dashboard'] as const;

export type LeaveListQuery = {
  page: number;
  pageSize: number;
  status?: LeaveRequestResponse['status'];
  type?: LeaveRequestResponse['type'];
  employeeId?: string;
};

export const leaveRequestsApi = {
  listOptions(query: LeaveListQuery) {
    return {
      queryKey: ['leave-requests', 'list', query] as const,
      queryFn: () =>
        request(
          `/leave-requests${buildQueryString({
            page: query.page,
            pageSize: query.pageSize,
            ...(query.status === undefined ? {} : { status: query.status }),
            ...(query.type === undefined ? {} : { type: query.type }),
            ...(query.employeeId === undefined ? {} : { employeeId: query.employeeId }),
          })}`,
          listLeaveRequestsResponseSchema,
        ),
    };
  },

  async create(input: CreateLeaveRequestInput): Promise<LeaveRequestResponse> {
    return request('/leave-requests', leaveRequestResponseSchema, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(createLeaveRequestSchema.parse(input)),
    });
  },

  async approve(id: string): Promise<LeaveRequestResponse> {
    return request(`/leave-requests/${id}/approve`, leaveRequestResponseSchema, { method: 'POST' });
  },

  async reject(id: string, reviewNote: string | null): Promise<LeaveRequestResponse> {
    return request(`/leave-requests/${id}/reject`, leaveRequestResponseSchema, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(rejectLeaveRequestSchema.parse({ reviewNote })),
    });
  },

  async cancel(id: string): Promise<LeaveRequestResponse> {
    return request(`/leave-requests/${id}/cancel`, leaveRequestResponseSchema, { method: 'POST' });
  },
};
