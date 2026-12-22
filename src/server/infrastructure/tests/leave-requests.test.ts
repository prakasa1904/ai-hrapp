import { beforeEach, describe, expect, it } from "vitest";

import { addDaysIso, todayIso } from "../../domain/dates.js";
import { ConflictError, InvalidStateError, NotFoundError, ValidationError } from "../../domain/errors.js";
import { buildTestContext } from "./context.js";

const wait = (milliseconds: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, milliseconds));

const HIRE_DATE = "2024-03-11";

describe("leave request use case", () => {
  let ctx: ReturnType<typeof buildTestContext>;
  let employeeId: string;

  beforeEach(async () => {
    ctx = buildTestContext();
    const department = await ctx.useCases.departments.create({ name: "People & Culture", description: null });
    const employee = await ctx.useCases.employees.create({
      firstName: "Siti",
      lastName: "Rahmawati",
      email: "siti@example.com",
      phone: null,
      jobTitle: "HR Business Partner",
      departmentId: department.id,
      managerId: null,
      employmentType: "full_time",
      hireDate: HIRE_DATE,
      salary: 12_000_000,
    });
    employeeId = employee.id;
  });

  it("creates a request and computes weekdays", async () => {
    const start = addDaysIso(todayIso(), -4);
    const end = addDaysIso(todayIso(), 4);
    const request = await ctx.useCases.leaveRequests.create({
      employeeId,
      type: "annual",
      startDate: start,
      endDate: end,
      reason: "Family time",
    });
    expect(request.status).toBe("pending");
    expect(request.days).toBeGreaterThan(0);
    expect(request.reviewedAt).toBeNull();
  });

  it("rejects ranges that end before they start", async () => {
    await expect(
      ctx.useCases.leaveRequests.create({
        employeeId,
        type: "sick",
        startDate: addDaysIso(todayIso(), 3),
        endDate: addDaysIso(todayIso(), 1),
      }),
    ).rejects.toThrow(ValidationError);
  });

  it("rejects requests for unknown employees", async () => {
    await expect(
      ctx.useCases.leaveRequests.create({
        employeeId: "44444444-4444-4444-8444-444444444444",
        type: "sick",
        startDate: todayIso(),
        endDate: todayIso(),
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it("rejects overlaps with pending and approved requests of the same employee", async () => {
    const start = addDaysIso(todayIso(), -10);
    const end = addDaysIso(todayIso(), -6);
    const first = await ctx.useCases.leaveRequests.create({ employeeId, type: "annual", startDate: start, endDate: end });
    await expect(
      ctx.useCases.leaveRequests.create({ employeeId, type: "sick", startDate: start, endDate: end }),
    ).rejects.toThrow(ConflictError);
    await ctx.useCases.leaveRequests.approve(first.id);
    await expect(
      ctx.useCases.leaveRequests.create({
        employeeId,
        type: "annual",
        startDate: addDaysIso(todayIso(), -7),
        endDate: addDaysIso(todayIso(), -5),
      }),
    ).rejects.toThrow(ConflictError);
  });

  it("allows overlaps with rejected or cancelled requests", async () => {
    const start = todayIso();
    const end = addDaysIso(todayIso(), 4);
    const first = await ctx.useCases.leaveRequests.create({ employeeId, type: "annual", startDate: start, endDate: end });
    await ctx.useCases.leaveRequests.reject(first.id, "Too many pending requests");
    const second = await ctx.useCases.leaveRequests.create({ employeeId, type: "annual", startDate: start, endDate: end });
    expect(second.id).not.toBe(first.id);
  });

  it("transitions a pending request through approve, reject and cancel", async () => {
    const request = await ctx.useCases.leaveRequests.create({
      employeeId,
      type: "unpaid",
      startDate: addDaysIso(todayIso(), -1),
      endDate: addDaysIso(todayIso(), 1),
    });
    const approved = await ctx.useCases.leaveRequests.approve(request.id);
    expect(approved.status).toBe("approved");
    expect(approved.reviewedAt).not.toBeNull();
    const rejectedId = (await ctx.useCases.leaveRequests.create({
      employeeId,
      type: "sick",
      startDate: addDaysIso(todayIso(), -8),
      endDate: addDaysIso(todayIso(), -8),
    })).id;
    const rejected = await ctx.useCases.leaveRequests.reject(rejectedId, "Needs a certificate");
    expect(rejected.status).toBe("rejected");
    expect(rejected.reviewNote).toBe("Needs a certificate");
    const cancelledId = (await ctx.useCases.leaveRequests.create({
      employeeId,
      type: "annual",
      startDate: addDaysIso(todayIso(), -15),
      endDate: addDaysIso(todayIso(), -12),
    })).id;
    const cancelled = await ctx.useCases.leaveRequests.cancel(cancelledId);
    expect(cancelled.status).toBe("cancelled");
  });

  it("blocks transitions from reviewed states and unknown ids", async () => {
    const request = await ctx.useCases.leaveRequests.create({
      employeeId,
      type: "annual",
      startDate: todayIso(),
      endDate: todayIso(),
    });
    await ctx.useCases.leaveRequests.approve(request.id);
    await expect(ctx.useCases.leaveRequests.approve(request.id)).rejects.toThrow(InvalidStateError);
    await expect(ctx.useCases.leaveRequests.reject(request.id)).rejects.toThrow(InvalidStateError);
    await expect(ctx.useCases.leaveRequests.cancel(request.id)).rejects.toThrow(InvalidStateError);
    await expect(ctx.useCases.leaveRequests.approve("55555555-5555-4555-8555-555555555555")).rejects.toThrow(NotFoundError);
  });

  it("lists newest-first with filters", async () => {
    const firstId = (
      await ctx.useCases.leaveRequests.create({ employeeId, type: "annual", startDate: addDaysIso(todayIso(), 1), endDate: addDaysIso(todayIso(), 3) })
    ).id;
    await wait(5);
    await ctx.useCases.leaveRequests.create({ employeeId, type: "sick", startDate: addDaysIso(todayIso(), -3), endDate: addDaysIso(todayIso(), -1) });
    await wait(5);
    const approvedId = (
      await ctx.useCases.leaveRequests.create({ employeeId, type: "sick", startDate: addDaysIso(todayIso(), 5), endDate: addDaysIso(todayIso(), 6) })
    ).id;
    await ctx.useCases.leaveRequests.approve(approvedId);
    const all = await ctx.useCases.leaveRequests.list({ page: 1, pageSize: 10 });
    expect(all.total).toBe(3);
    expect(all.items[0]?.id).toBe(approvedId);
    const sickOnly = await ctx.useCases.leaveRequests.list({ page: 1, pageSize: 10, type: "sick" });
    expect(sickOnly.total).toBe(2);
    const approvedOnly = await ctx.useCases.leaveRequests.list({ page: 1, pageSize: 10, status: "approved" });
    expect(approvedOnly.items).toHaveLength(1);
    const secondPage = await ctx.useCases.leaveRequests.list({ page: 2, pageSize: 2 });
    expect(secondPage.total).toBe(3);
    expect(secondPage.items[0]?.id).toBe(firstId);
  });
});
