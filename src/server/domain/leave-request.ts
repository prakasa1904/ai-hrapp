import { InvalidStateError, ValidationError } from "./errors.js";
import { nowIso } from "./dates.js";

export const LEAVE_TYPES = ["annual", "sick", "unpaid", "parental"] as const;
export type LeaveType = (typeof LEAVE_TYPES)[number];

export const LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export type LeaveStatus = (typeof LEAVE_STATUSES)[number];

export const PENDING_LEAVE_STATUS: LeaveStatus = "pending";

export interface LeaveRequest {
  id: string;
  employeeId: string;
  type: LeaveType;
  startDate: string;
  endDate: string;
  days: number;
  reason: string | null;
  status: LeaveStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
}

export function validateLeaveReason(reason: string | null | undefined): string | null {
  if (reason === undefined || reason === null) {
    return null;
  }
  const trimmed = reason.trim();
  if (trimmed.length > 500) {
    throw new ValidationError("Leave reason must be at most 500 characters");
  }
  return trimmed;
}

export function isActiveLeave(status: LeaveStatus): boolean {
  return status === "pending" || status === "approved";
}

export function leaveRangesOverlap(
  leftStart: string,
  leftEnd: string,
  rightStart: string,
  rightEnd: string,
): boolean {
  return leftStart <= rightEnd && rightStart <= leftEnd;
}

export interface LeaveTransition {
  targetStatus: LeaveStatus;
  reviewNote: string | null;
}

export interface ReviewedLeaveRequest extends LeaveRequest {
  reviewedAt: string;
}

function transitionLeave(request: LeaveRequest, transition: LeaveTransition): ReviewedLeaveRequest {
  if (request.status !== PENDING_LEAVE_STATUS) {
    throw new InvalidStateError(`Leave request cannot transition from ${request.status} to ${transition.targetStatus}`);
  }
  return {
    ...request,
    status: transition.targetStatus,
    reviewedAt: nowIso(),
    reviewNote: transition.targetStatus === "rejected" ? transition.reviewNote : null,
  };
}

export function approveLeave(request: LeaveRequest): ReviewedLeaveRequest {
  return transitionLeave(request, { targetStatus: "approved", reviewNote: null });
}

export function rejectLeave(request: LeaveRequest, reviewNote?: string | null): ReviewedLeaveRequest {
  return transitionLeave(request, { targetStatus: "rejected", reviewNote: reviewNote ?? null });
}

export function cancelLeave(request: LeaveRequest): ReviewedLeaveRequest {
  return transitionLeave(request, { targetStatus: "cancelled", reviewNote: null });
}
