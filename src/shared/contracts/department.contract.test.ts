import { describe, expect, it } from "vitest";

import {
  createDepartmentSchema,
  listDepartmentsQuerySchema,
  listDepartmentsResponseSchema,
  updateDepartmentSchema,
} from "./department.contract.js";

describe("createDepartmentSchema", () => {
  it("parses a valid payload", () => {
    const parsed = createDepartmentSchema.parse({ name: "Engineering", description: "Builds the product" });
    expect(parsed.name).toBe("Engineering");
    expect(parsed.description).toBe("Builds the product");
  });

  it("allows a missing description", () => {
    const parsed = createDepartmentSchema.parse({ name: "Design" });
    expect(parsed.description).toBeNull();
  });

  it("rejects short and long names", () => {
    expect(() => createDepartmentSchema.parse({ name: "E" })).toThrow();
    expect(() => createDepartmentSchema.parse({ name: "x".repeat(61) })).toThrow();
  });
});

describe("updateDepartmentSchema", () => {
  it("requires at least one field", () => {
    expect(() => updateDepartmentSchema.parse({})).toThrow();
    expect(updateDepartmentSchema.parse({ name: "Product" })).toBeDefined();
  });
});

describe("listDepartmentsQuerySchema", () => {
  it("applies pagination defaults", () => {
    expect(listDepartmentsQuerySchema.parse({})).toMatchObject({ page: 1, pageSize: 20 });
  });

  it("coerces and bounds pageSize", () => {
    expect(() => listDepartmentsQuerySchema.parse({ pageSize: "999" })).toThrow();
    expect(listDepartmentsQuerySchema.parse({ page: "2", pageSize: "5" })).toMatchObject({ page: 2, pageSize: 5 });
  });
});

describe("listDepartmentsResponseSchema", () => {
  it("parses a page envelope", () => {
    const parsed = listDepartmentsResponseSchema.parse({
      items: [
        { id: "11111111-1111-4111-8111-111111111111", name: "Sales", description: null, employeeCount: 3, createdAt: "s" },
      ],
      total: 6,
      page: 1,
      pageSize: 20,
    });
    expect(parsed.items).toHaveLength(1);
  });
});
