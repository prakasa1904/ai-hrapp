import { describe, expect, it } from "vitest";

import { createLeaveRequestSchema, listLeaveRequestsQuerySchema } from "./leave-request.contract.js";

const VALID_LEAVE = {
  employeeId: "11111111-1111-4111-8111-111111111111",
  type: "annual",
  startDate: "2026-03-02",
  endDate: "2026-03-06",
};

describe("createLeaveRequestSchema", () => {
  it("parses a valid payload", () => {
    const parsed = createLeaveRequestSchema.parse({ ...VALID_LEAVE, reason: "Offsite" });
    expect(parsed.type).toBe("annual");
    expect(parsed.reason).toBe("Offsite");
  });

  it("rejects unknown leave types", () => {
    expect(() => createLeaveRequestSchema.parse({ ...VALID_LEAVE, type: "vacation" })).toThrow();
  });

  it("rejects malformed dates", () => {
    expect(() => createLeaveRequestSchema.parse({ ...VALID_LEAVE, startDate: "02-03-2026" })).toThrow();
  });
});

describe("listLeaveRequestsQuerySchema", () => {
  it("applies defaults and optional filters", () => {
    expect(listLeaveRequestsQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
    expect(listLeaveRequestsQuerySchema.parse({ status: "pending", employeeId: VALID_LEAVE.employeeId })).toMatchObject({
      status: "pending",
    });
  });
});
