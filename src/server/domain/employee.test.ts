import { describe, expect, it } from "vitest";

import { validateDepartmentName } from "./department.js";
import { ValidationError } from "./errors.js";
import {
  assertNotOwnManager,
  validateEmail,
  validateEmployeeName,
  validateJobTitle,
  validateSalary,
} from "./employee.js";

describe("validateEmail", () => {
  it("normalizes and accepts valid addresses", () => {
    expect(validateEmail("  Budi.Santoso@Example.COM ")).toBe("budi.santoso@example.com");
  });

  it("rejects malformed addresses", () => {
    expect(() => {
      validateEmail("not-an-email");
    }).toThrow(ValidationError);
    expect(() => {
      validateEmail("a@b");
    }).toThrow(ValidationError);
    expect(() => {
      validateEmail("");
    }).toThrow(ValidationError);
  });
});

describe("validateEmployeeName", () => {
  it("trims whitespace", () => {
    expect(validateEmployeeName("  Budi  ", "firstName")).toBe("Budi");
  });

  it("rejects empty names", () => {
    expect(() => {
      validateEmployeeName("   ", "lastName");
    }).toThrow(ValidationError);
  });
});

describe("validateJobTitle", () => {
  it("trims and enforces the length limit", () => {
    expect(validateJobTitle(" Engineer ")).toBe("Engineer");
    expect(() => {
      validateJobTitle("x".repeat(101));
    }).toThrow(ValidationError);
  });
});

describe("validateSalary", () => {
  it("accepts whole IDR amounts", () => {
    expect(validateSalary(15_000_000)).toBe(15_000_000);
    expect(validateSalary(0)).toBe(0);
  });

  it("rejects fractions and negatives", () => {
    expect(() => {
      validateSalary(1.5);
    }).toThrow(ValidationError);
    expect(() => {
      validateSalary(-1000);
    }).toThrow(ValidationError);
  });
});

describe("assertNotOwnManager", () => {
  it("allows a null manager", () => {
    expect(() => {
      assertNotOwnManager("emp_1", null);
    }).not.toThrow();
  });

  it("allows a different manager", () => {
    expect(() => {
      assertNotOwnManager("emp_1", "emp_2");
    }).not.toThrow();
  });

  it("rejects an employee managing themselves", () => {
    expect(() => {
      assertNotOwnManager("emp_1", "emp_1");
    }).toThrow(ValidationError);
  });
});

describe("validateDepartmentName", () => {
  it("accepts names within the allowed length", () => {
    expect(validateDepartmentName("Engineering")).toBe("Engineering");
  });

  it("rejects names that are too short", () => {
    expect(() => validateDepartmentName("E")).toThrow(ValidationError);
  });

  it("rejects names that are too long", () => {
    expect(() => {
      validateDepartmentName("x".repeat(61));
    }).toThrow(ValidationError);
  });
});
