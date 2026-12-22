import { describe, expect, it } from "vitest";

import { addDaysIso, assertValidIsoDateRange, countWeekdays } from "./dates.js";
import { ValidationError } from "./errors.js";

describe("countWeekdays", () => {
  it("counts a single weekday as one day", () => {
    expect(countWeekdays("2026-12-21", "2026-12-21")).toBe(1);
  });

  it("counts zero days for a single weekend day", () => {
    expect(countWeekdays("2026-12-19", "2026-12-19")).toBe(0);
    expect(countWeekdays("2026-12-20", "2026-12-20")).toBe(0);
  });

  it("counts only weekdays across a range", () => {
    expect(countWeekdays("2026-12-14", "2026-12-20")).toBe(5);
  });

  it("counts the full range end inclusive", () => {
    expect(countWeekdays("2026-12-21", "2026-12-25")).toBe(5);
  });

  it("spans month boundaries", () => {
    expect(countWeekdays("2026-01-30", "2026-02-02")).toBe(2);
  });

  it("rejects invalid dates", () => {
    expect(() => {
      countWeekdays("2026-13-99", "2026-12-20");
    }).toThrow(ValidationError);
  });
});

describe("addDaysIso", () => {
  it("adds days across month boundaries", () => {
    expect(addDaysIso("2026-01-30", 3)).toBe("2026-02-02");
  });

  it("supports negative offsets", () => {
    expect(addDaysIso("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("assertValidIsoDateRange", () => {
  it("accepts equal dates", () => {
    expect(() => {
      assertValidIsoDateRange("2026-12-21", "2026-12-21");
    }).not.toThrow();
  });

  it("accepts an ordered range", () => {
    expect(() => {
      assertValidIsoDateRange("2026-12-01", "2026-12-31");
    }).not.toThrow();
  });

  it("rejects end before start", () => {
    expect(() => {
      assertValidIsoDateRange("2026-12-21", "2026-12-20");
    }).toThrow(ValidationError);
  });

  it("rejects malformed dates", () => {
    expect(() => {
      assertValidIsoDateRange("21-12-2026", "2026-12-20");
    }).toThrow(ValidationError);
  });
});
