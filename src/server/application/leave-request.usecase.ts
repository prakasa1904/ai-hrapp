import { randomUUID } from "node:crypto";

import { assertValidIsoDateRange, countWeekdays } from "../domain/dates.js";
import { approveLeave, cancelLeave, rejectLeave, type LeaveRequest, validateLeaveReason } from "../domain/leave-request.js";
import type { ReviewedLeaveRequest } from "../domain/leave-request.js";
import { ConflictError, NotFoundError } from "../domain/errors.js";
import type {
  EmployeeRepository,
  LeaveRequestRepository,
  LeaveRequestWithEmployeeName,
} from "./repositories.js";

export interface LeaveRequestListQuery {
  page: number;
  pageSize: number;
  status?: "pending" | "approved" | "rejected" | "cancelled";
  employeeId?: string;
  type?: "annual" | "sick" | "unpaid" | "parental";
}

export interface LeaveRequestListPage {
  items: Array<LeaveRequest & { employeeName: string }>;
  total: number;
  page: number;
  pageSize: number;
}

export interface CreateLeaveRequestInput {
  employeeId: string;
  type: "annual" | "sick" | "unpaid" | "parental";
  startDate: string;
  endDate: string;
  reason?: string | null;
}

export interface LeaveRequestUseCase {
  get(id: string): Promise<LeaveRequestWithEmployeeName>;
  list(query: LeaveRequestListQuery): Promise<LeaveRequestListPage>;
  create(input: CreateLeaveRequestInput): Promise<LeaveRequest>;
  approve(id: string): Promise<LeaveRequest>;
  reject(id: string, reviewNote?: string | null): Promise<LeaveRequest>;
  cancel(id: string): Promise<LeaveRequest>;
}

async function transition(
  leaveRequests: LeaveRequestRepository,
  id: string,
  apply: (request: LeaveRequest) => ReviewedLeaveRequest,
): Promise<LeaveRequest> {
  const request = await leaveRequests.findById(id);
  if (request === null) {
    throw new NotFoundError(`Leave request ${id} does not exist`);
  }
  const updated = apply(request);
  const saved = await leaveRequests.updateById(id, {
    status: updated.status,
    reviewedAt: updated.reviewedAt,
    reviewNote: updated.reviewNote,
  });
  if (saved === null) {
    throw new NotFoundError(`Leave request ${id} does not exist`);
  }
  return saved;
}

export function createLeaveRequestUseCase(
  employees: EmployeeRepository,
  leaveRequests: LeaveRequestRepository,
): LeaveRequestUseCase {
  return {
    async get(id) {
      const request = await leaveRequests.findByIdWithRelations(id);
      if (request === null) {
        throw new NotFoundError(`Leave request ${id} does not exist`);
      }
      return request;
    },

    async list({ page, pageSize, ...filters }) {
      const offset = (page - 1) * pageSize;
      const { rows, total } = await leaveRequests.findPage(filters, pageSize, offset);
      return { items: rows, total, page, pageSize };
    },

    async create(input) {
      assertValidIsoDateRange(input.startDate, input.endDate);
      const employee = await employees.findById(input.employeeId);
      if (employee === null) {
        throw new NotFoundError(`Employee ${input.employeeId} does not exist`);
      }
      const overlapping = await leaveRequests.findOverlappingActive(
        input.employeeId,
        input.startDate,
        input.endDate,
      );
      if (overlapping.length > 0) {
        throw new ConflictError(
          `Leave request overlaps with ${overlapping.length} pending or approved leave request(s) for this employee`,
        );
      }
      const request: LeaveRequest = {
        id: randomUUID(),
        employeeId: input.employeeId,
        type: input.type,
        startDate: input.startDate,
        endDate: input.endDate,
        days: countWeekdays(input.startDate, input.endDate),
        reason: validateLeaveReason(input.reason),
        status: "pending",
        reviewedAt: null,
        reviewNote: null,
        createdAt: new Date().toISOString(),
      };
      await leaveRequests.insert(request);
      return request;
    },

    async approve(id) {
      return transition(leaveRequests, id, approveLeave);
    },

    async reject(id, reviewNote) {
      return transition(leaveRequests, id, (request) => rejectLeave(request, reviewNote));
    },

    async cancel(id) {
      return transition(leaveRequests, id, cancelLeave);
    },
  };
}
