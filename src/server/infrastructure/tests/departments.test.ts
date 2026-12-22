import { describe, expect, it } from "vitest";

import { ConflictError, NotFoundError, ValidationError } from "../../domain/errors.js";
import { buildTestContext } from "./context.js";

describe("department use case", () => {
  it("creates and lists departments with employee counts", async () => {
    const ctx = buildTestContext();
    const engineering = await ctx.useCases.departments.create({ name: "Engineering", description: "Builds the product" });
    await ctx.useCases.departments.create({ name: "Design", description: null });
    expect(engineering.employeeCount).toBe(0);

    const listing = await ctx.useCases.departments.list({ page: 1, pageSize: 10 });
    expect(listing.total).toBe(2);
    expect(listing.items).toHaveLength(2);
  });

  it("rejects a duplicate department name", async () => {
    const ctx = buildTestContext();
    await ctx.useCases.departments.create({ name: "Finance", description: null });
    await expect(ctx.useCases.departments.create({ name: "finance ", description: null })).rejects.toThrow(ConflictError);
    await expect(ctx.useCases.departments.create({ name: "F", description: null })).rejects.toThrow(ValidationError);
  });

  it("gets a single department", async () => {
    const ctx = buildTestContext();
    const created = await ctx.useCases.departments.create({ name: "Sales", description: null });
    const fetched = await ctx.useCases.departments.get(created.id);
    expect(fetched.name).toBe("Sales");
  });

  it("updates a department and enforces unique names", async () => {
    const ctx = buildTestContext();
    await ctx.useCases.departments.create({ name: "Product", description: "A" });
    const other = await ctx.useCases.departments.create({ name: "Design", description: "B" });
    const updated = await ctx.useCases.departments.update(other.id, { name: "People & Culture" });
    expect(updated.name).toBe("People & Culture");
    await expect(ctx.useCases.departments.update(other.id, { name: "Product" })).rejects.toThrow(ConflictError);
    await expect(ctx.useCases.departments.get(other.id)).resolves.toHaveProperty("name", "People & Culture");
  });

  it("rejects updates and deletes for missing departments", async () => {
    const ctx = buildTestContext();
    await expect(ctx.useCases.departments.update("11111111-1111-4111-8111-000000000001", { name: "Nope" })).rejects.toThrow(
      NotFoundError,
    );
    await expect(ctx.useCases.departments.delete("11111111-1111-4111-8111-000000000001")).rejects.toThrow(NotFoundError);
  });

  it("counts employees on department pages after employees are added", async () => {
    const ctx = buildTestContext();
    const department = await ctx.useCases.departments.create({ name: "Engineering", description: null });
    await ctx.useCases.employees.create({
      firstName: "Budi",
      lastName: "Santoso",
      email: "budi@example.com",
      jobTitle: "Engineer",
      departmentId: department.id,
      employmentType: "full_time",
      hireDate: "2024-01-15",
      phone: null,
      managerId: null,
      salary: 15_000_000,
    });
    await ctx.useCases.employees.create({
      firstName: "Siti",
      lastName: "Rahmawati",
      email: "siti@example.com",
      jobTitle: "Engineer",
      departmentId: department.id,
      employmentType: "contract",
      hireDate: "2025-06-01",
      salary: 800_000,
      phone: null,
      managerId: null,
    });
    const listing = await ctx.useCases.departments.list({ page: 1, pageSize: 5 });
    expect(listing.items[0]?.employeeCount).toBe(2);
  });

  it("refuses to delete a department that still has employees", async () => {
    const ctx = buildTestContext();
    const department = await ctx.useCases.departments.create({ name: "Finance", description: null });
    await ctx.useCases.employees.create({
      firstName: "Dinda",
      lastName: "Melati",
      email: "dinda@example.com",
      jobTitle: "Accountant",
      departmentId: department.id,
      employmentType: "full_time",
      hireDate: "2023-03-10",
      salary: 9_000_000,
      phone: null,
      managerId: null,
    });
    await expect(ctx.useCases.departments.delete(department.id)).rejects.toThrow(ConflictError);
    const empty = await ctx.useCases.departments.create({ name: "Design", description: null });
    await ctx.useCases.departments.delete(empty.id);
    await expect(ctx.useCases.departments.get(empty.id)).rejects.toThrow(NotFoundError);
  });
});
