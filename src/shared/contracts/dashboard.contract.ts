import { z } from "zod";

import { leaveTypeSchema } from "./leave-request.contract.js";

export const headcountByStatusSchema = z
  .object({
  active: z.number().int().nonnegative(),
  onLeave: z.number().int().nonnegative(),
  terminated: z.number().int().nonnegative(),
  })
  .strict();

export const departmentHeadcountSchema = z.object({
  departmentId: z.uuid(),
  departmentName: z.string(),
  employeeCount: z.number().int().nonnegative(),
});

export const leaveSummarySchema = z.object({
  id: z.uuid(),
  employeeId: z.uuid(),
  employeeName: z.string(),
  type: leaveTypeSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  days: z.number().int().nonnegative(),
});

export const dashboardResponseSchema = z.object({
  headcountByStatus: headcountByStatusSchema,
  headcountByDepartment: z.array(departmentHeadcountSchema),
  employeesOnLeaveToday: z.array(leaveSummarySchema.omit({ id: true })),
  pendingLeaveRequests: z.number().int().nonnegative(),
  newHiresLast30Days: z.number().int().nonnegative(),
  upcomingApprovedLeaves: z.array(leaveSummarySchema),
});

export type DashboardResponse = z.infer<typeof dashboardResponseSchema>;
export type DepartmentHeadcount = z.infer<typeof departmentHeadcountSchema>;
export type LeaveSummary = z.infer<typeof leaveSummarySchema>;
