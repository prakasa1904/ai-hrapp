import { z } from "zod";

export const leaveTypeSchema = z.enum(["annual", "sick", "unpaid", "parental"]);
export const leaveStatusSchema = z.enum(["pending", "approved", "rejected", "cancelled"]);

export const createLeaveRequestSchema = z.object({
  employeeId: z.uuid(),
  type: leaveTypeSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  reason: z.string().max(500).optional().nullable(),
});

export const rejectLeaveRequestSchema = z.object({
  reviewNote: z.string().trim().max(500).optional(),
});

export const listLeaveRequestsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  status: leaveStatusSchema.optional(),
  employeeId: z.uuid().optional(),
  type: leaveTypeSchema.optional(),
});

export const leaveRequestResponseSchema = z.object({
  id: z.uuid(),
  employeeId: z.uuid(),
  employeeName: z.string(),
  type: leaveTypeSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  days: z.number().int().nonnegative(),
  reason: z.string().nullable(),
  status: leaveStatusSchema,
  reviewedAt: z.string().nullable(),
  reviewNote: z.string().nullable(),
  createdAt: z.string(),
});

export const listLeaveRequestsResponseSchema = z.object({
  items: z.array(leaveRequestResponseSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});

export type CreateLeaveRequestInput = z.infer<typeof createLeaveRequestSchema>;
export type RejectLeaveRequestInput = z.infer<typeof rejectLeaveRequestSchema>;
export type LeaveRequestResponse = z.infer<typeof leaveRequestResponseSchema>;
export type ListLeaveRequestsQuery = z.infer<typeof listLeaveRequestsQuerySchema>;
