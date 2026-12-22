import { describe, expect, it } from "vitest";

import {
  createEmployeeSchema,
  listEmployeesQuerySchema,
  updateEmployeeSchema,
} from "./employee.contract.js";

const VALID_EMPLOYEE = {
  firstName: "Budi",
  lastName: "Santoso",
  email: "budi.santoso@example.com",
  jobTitle: "Staff Engineer",
  departmentId: "11111111-1111-4111-8111-111111111111",
  employmentType: "full_time",
  hireDate: "2025-02-10",
  salary: 15_000_000,
};

describe("createEmployeeSchema", () => {
  it("parses a valid payload", () => {
    expect(createEmployeeSchema.parse(VALID_EMPLOYEE).firstName).toBe("Budi");
  });

  it("allows optional managerId and phone", () => {
    const parsed = createEmployeeSchema.parse({ ...VALID_EMPLOYEE, managerId: null, phone: null });
    expect(parsed.managerId).toBeNull();
    expect(parsed.phone).toBeNull();
  });

  it("rejects non-integer salary and bad emails", () => {
    expect(() => createEmployeeSchema.parse({ ...VALID_EMPLOYEE, salary: 1.5 })).toThrow();
    expect(() => createEmployeeSchema.parse({ ...VALID_EMPLOYEE, email: "nope" })).toThrow();
  });
});

describe("updateEmployeeSchema", () => {
  it("requires at least one field", () => {
    expect(() => updateEmployeeSchema.parse({})).toThrow();
  });

  it("rejects unknown employment types", () => {
    expect(() => updateEmployeeSchema.parse({ employmentType: "freelance" })).toThrow();
  });
});

describe("listEmployeesQuerySchema", () => {
  it("applies defaults and coerces strings", () => {
    expect(listEmployeesQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20, sort: "name", order: "asc" });
    expect(listEmployeesQuerySchema.parse({ page: "2", pageSize: "10", status: "active" })).toMatchObject({
      page: 2,
      pageSize: 10,
      status: "active",
    });
  });

  it("bounds pageSize at 100", () => {
    expect(() => listEmployeesQuerySchema.parse({ pageSize: "101" })).toThrow();
  });
});
