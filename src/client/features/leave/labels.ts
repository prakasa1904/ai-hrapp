import type { BadgeTone } from '../../shared/ui/badge';
import { z } from 'zod';

import { leaveStatusSchema, leaveTypeSchema } from '../../../shared/contracts/leave-request.contract';

export type LeaveStatus = z.infer<typeof leaveStatusSchema>;
export type LeaveType = z.infer<typeof leaveTypeSchema>;

export const LEAVE_TYPE_LABELS: Record<LeaveType, string> = {
  annual: 'Annual',
  sick: 'Sick',
  unpaid: 'Unpaid',
  parental: 'Parental',
};

export const LEAVE_TYPE_TONES: Record<LeaveType, BadgeTone> = {
  annual: 'emerald',
  sick: 'rose',
  unpaid: 'amber',
  parental: 'indigo',
};

export const LEAVE_STATUS_TONES: Record<LeaveStatus, BadgeTone> = {
  pending: 'amber',
  approved: 'emerald',
  rejected: 'rose',
  cancelled: 'neutral',
};

export const LEAVE_STATUS_LABELS: Record<LeaveStatus, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};
