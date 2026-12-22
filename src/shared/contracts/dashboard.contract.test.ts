import { describe, expect, it } from "vitest";

import { dashboardResponseSchema } from "./dashboard.contract.js";

const EMPLOYEE_ID = "11111111-1111-4111-8111-111111111111";

describe("dashboardResponseSchema", () => {
  it("parses the summary envelope", () => {
    const parsed = dashboardResponseSchema.parse({
      headcountByStatus: { active: 40, onLeave: 3, terminated: 5 },
      headcountByDepartment: [
        { departmentId: EMPLOYEE_ID, departmentName: "Engineering", employeeCount: 8 },
      ],
      employeesOnLeaveToday: [
        { employeeId: EMPLOYEE_ID, employeeName: "Budi Santoso", type: "annual", startDate: "2026-12-19", endDate: "2026-12-26", days: 6 },
      ],
      pendingLeaveRequests: 4,
      newHiresLast30Days: 2,
      upcomingApprovedLeaves: [
        {
          id: "22222222-2222-4222-8222-222222222222",
          employeeId: EMPLOYEE_ID,
          employeeName: "Siti Rahmawati",
          type: "sick",
          startDate: "2026-12-28",
          endDate: "2026-12-29",
          days: 2,
        },
      ],
    });
    expect(parsed.headcountByStatus.active).toBe(40);
    expect(parsed.upcomingApprovedLeaves).toHaveLength(1);
  });

  it("rejects unknown status buckets", () => {
    expect(() =>
      dashboardResponseSchema.parse({
        headcountByStatus: { active: 1, onLeave: 2, terminated: 3, extra: 4 },
        headcountByDepartment: [],
        employeesOnLeaveToday: [],
        pendingLeaveRequests: 0,
        newHiresLast30Days: 0,
        upcomingApprovedLeaves: [],
      }),
    ).toThrow();
  });
});
