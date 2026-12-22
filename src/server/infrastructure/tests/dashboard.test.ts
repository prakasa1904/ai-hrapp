import { describe, expect, it } from "vitest";

import { addDaysIso, todayIso } from "../../domain/dates.js";
import type { NewEmployeeFields } from "../../domain/employee.js";
import { buildTestContext } from "./context.js";

describe("dashboard use case", () => {
  it("summarises headcount, leaves and recent hires", async () => {
    const ctx = buildTestContext();
    const engineering = await ctx.useCases.departments.create({ name: "Engineering", description: null });
    const design = await ctx.useCases.departments.create({ name: "Design", description: null });
    const makeEmployee = (overrides: Partial<NewEmployeeFields>) => ctx.useCases.employees.create({
      firstName: "First",
      lastName: "Last",
      email: `first${Math.random().toString(36).slice(2)}@example.com`,
      phone: null,
      jobTitle: "Engineer",
      departmentId: engineering.id,
      managerId: null,
      employmentType: "full_time",
      hireDate: "2024-01-15",
      salary: 10_000_000,
      ...overrides,
    });

    const junior = await makeEmployee({ departmentId: engineering.id, hireDate: addDaysIso(todayIso(), -10) });
    await makeEmployee({ departmentId: engineering.id });
    const designer = await makeEmployee({
      departmentId: design.id,
      firstName: "Dina",
      lastName: "Raya",
    });
    await ctx.useCases.employees.terminate(junior.id);

    const futureLeaveId = (
      await ctx.useCases.leaveRequests.create({
        employeeId: designer.id,
        type: "annual",
        startDate: addDaysIso(todayIso(), 2),
        endDate: addDaysIso(todayIso(), 8),
      })
    ).id;
    const pastLeaveId = (
      await ctx.useCases.leaveRequests.create({
        employeeId: designer.id,
        type: "sick",
        startDate: addDaysIso(todayIso(), -4),
        endDate: addDaysIso(todayIso(), -2),
      })
    ).id;
    const todayLeaveId = (
      await ctx.useCases.leaveRequests.create({
        employeeId: designer.id,
        type: "sick",
        startDate: addDaysIso(todayIso(), -1),
        endDate: addDaysIso(todayIso(), 1),
      })
    ).id;

    const summary = await ctx.useCases.dashboard.getSummary(todayIso());
    expect(summary.headcountByStatus).toEqual({ active: 2, onLeave: 0, terminated: 1 });
    expect(summary.pendingLeaveRequests).toBe(3);
    expect(summary.newHiresLast30Days).toBe(1);
    expect(summary.headcountByDepartment).toEqual([
      { departmentId: design.id, departmentName: "Design", employeeCount: 1 },
      { departmentId: engineering.id, departmentName: "Engineering", employeeCount: 2 },
    ]);
    expect(summary.employeesOnLeaveToday).toHaveLength(0);
    expect(summary.upcomingApprovedLeaves).toHaveLength(0);

    await ctx.useCases.leaveRequests.cancel(pastLeaveId);
    await ctx.useCases.leaveRequests.approve(todayLeaveId);
    await ctx.useCases.leaveRequests.approve(futureLeaveId);

    const afterReview = await ctx.useCases.dashboard.getSummary(todayIso());
    expect(afterReview.pendingLeaveRequests).toBe(0);
    expect(afterReview.employeesOnLeaveToday).toHaveLength(1);
    expect(afterReview.employeesOnLeaveToday[0]?.employeeName).toBe("Dina Raya");
    expect(afterReview.upcomingApprovedLeaves).toHaveLength(1);
    expect(afterReview.upcomingApprovedLeaves[0]?.employeeName).toBe("Dina Raya");
    expect(afterReview.headcountByStatus).toEqual({ active: 2, onLeave: 0, terminated: 1 });
    expect(futureLeaveId).toBeDefined();
  });
});
