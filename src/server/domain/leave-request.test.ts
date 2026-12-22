import { describe, expect, it } from "vitest";

import { InvalidStateError } from "./errors.js";
import { approveLeave, cancelLeave, isActiveLeave, leaveRangesOverlap, rejectLeave } from "./leave-request.js";

function makePendingRequest(overrides: Record<string, unknown> = {}): unknown {
  return {
    id: "req_1",
    employeeId: "emp_1",
    type: "annual",
    startDate: "2026-12-21",
    endDate: "2026-12-25",
    days: 5,
    reason: null,
    status: "pending",
    reviewedAt: null,
    reviewNote: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("leave status transitions", () => {
  it("approves a pending request", () => {
    const request = approveLeave(makePendingRequest() as never);
    expect(request.status).toBe("approved");
    expect(request.reviewNote).toBeNull();
  });

  it("rejects a pending request with a note", () => {
    const request = rejectLeave(makePendingRequest() as never, "Too many absences");
    expect(request.status).toBe("rejected");
    expect(request.reviewNote).toBe("Too many absences");
  });

  it("cancels a pending request", () => {
    const request = cancelLeave(makePendingRequest() as never);
    expect(request.status).toBe("cancelled");
  });

  it("forbids approving a request that is not pending", () => {
    const approved = makePendingRequest({ status: "approved" });
    expect(() => approveLeave(approved as never)).toThrow(InvalidStateError);
  });

  it("forbids rejecting an approved request", () => {
    const approved = makePendingRequest({ status: "approved" });
    expect(() => rejectLeave(approved as never)).toThrow(InvalidStateError);
  });

  it("forbids cancelling a rejected request", () => {
    const rejected = makePendingRequest({ status: "rejected" });
    expect(() => cancelLeave(rejected as never)).toThrow(InvalidStateError);
  });
});

describe("isActiveLeave", () => {
  it("treats pending and approved as active", () => {
    expect(isActiveLeave("pending")).toBe(true);
    expect(isActiveLeave("approved")).toBe(true);
  });

  it("treats rejected and cancelled as inactive", () => {
    expect(isActiveLeave("rejected")).toBe(false);
    expect(isActiveLeave("cancelled")).toBe(false);
  });
});

describe("leaveRangesOverlap", () => {
  it("detects overlapping ranges", () => {
    expect(leaveRangesOverlap("2026-12-20", "2026-12-27", "2026-12-27", "2026-12-30")).toBe(true);
  });

  it("allows touching ranges that do not overlap", () => {
    expect(leaveRangesOverlap("2026-12-20", "2026-12-26", "2026-12-27", "2026-12-30")).toBe(false);
  });

  it("detects complete containment", () => {
    expect(leaveRangesOverlap("2026-12-20", "2026-12-30", "2026-12-24", "2026-12-26")).toBe(true);
  });
});
