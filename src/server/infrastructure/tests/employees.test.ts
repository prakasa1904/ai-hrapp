import { beforeEach, describe, expect, it } from "vitest";

import { addDaysIso, todayIso } from "../../domain/dates.js";
import type { NewEmployeeFields } from "../../domain/employee.js";
import { ConflictError, InvalidStateError, NotFoundError, ValidationError } from "../../domain/errors.js";
import { buildTestContext } from "./context.js";

const HIRE_DATE = "2024-03-11";

async function makeDepartment(ctx: ReturnType<typeof buildTestContext>) {
  return ctx.useCases.departments.create({ name: "Engineering", description: null });
}

const baseEmployee: Omit<NewEmployeeFields, "departmentId"> = {
  firstName: "Budi",
  lastName: "Santoso",
  email: "budi.santoso@example.com",
  phone: null,
  jobTitle: "Software Engineer",
  managerId: null,
  employmentType: "full_time",
  hireDate: HIRE_DATE,
  salary: 15_000_000,
};

describe("employee use case", () => {
  let ctx: ReturnType<typeof buildTestContext>;
  let department: Awaited<ReturnType<ReturnType<typeof buildTestContext>["useCases"]["departments"]["create"]>>;

  beforeEach(async () => {
    ctx = buildTestContext();
    department = await makeDepartment(ctx);
  });

  it("creates an employee with an auto-generated code", async () => {
    const first = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    expect(first.employeeCode).toBe("EMP-0001");
    expect(first.status).toBe("active");
    const second = await ctx.useCases.employees.create({ ...baseEmployee, email: "siti@example.com", departmentId: department.id });
    expect(second.employeeCode).toBe("EMP-0002");
  });

  it("rejects duplicate emails", async () => {
    await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    await expect(ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id })).rejects.toThrow(ConflictError);
  });

  it("rejects self-management and missing managers", async () => {
    const employee = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    await expect(
      ctx.useCases.employees.update(employee.id, { managerId: employee.id }),
    ).rejects.toThrow(ValidationError);
    await expect(
      ctx.useCases.employees.create({ ...baseEmployee, email: "x@example.com", departmentId: department.id, managerId: "11111111-1111-4111-8111-000000000001" }),
    ).rejects.toThrow(NotFoundError);
  });

  it("links managers and exposes department and manager names", async () => {
    const manager = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    const report = await ctx.useCases.employees.create({
      ...baseEmployee,
      email: "cici@example.com",
      departmentId: department.id,
      managerId: manager.id,
    });
    const fetched = await ctx.useCases.employees.get(report.id);
    expect(fetched.departmentName).toBe("Engineering");
    expect(fetched.managerName).toBe("Budi Santoso");
  });

  it("rejects missing departments on create and on transfer", async () => {
    await expect(
      ctx.useCases.employees.create({ ...baseEmployee, departmentId: "22222222-2222-4222-8222-222222222222" }),
    ).rejects.toThrow(NotFoundError);
    const employee = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    await expect(ctx.useCases.employees.update(employee.id, { departmentId: "33333333-3333-4333-8333-333333333333" })).rejects.toThrow(
      NotFoundError,
    );
  });

  it("searches, filters and sorts", async () => {
    await ctx.useCases.employees.create({ ...baseEmployee, email: "budi@example.com", departmentId: department.id });
    await ctx.useCases.employees.create({
      ...baseEmployee,
      firstName: "Siti",
      email: "siti@example.com",
      hireDate: addDaysIso(todayIso(), -30),
      salary: 9_000_000,
      departmentId: department.id,
    });
    const byName = await ctx.useCases.employees.list({ page: 1, pageSize: 10, sort: "name", order: "asc" });
    expect(byName.items.map((item) => item.firstName)).toEqual(["Budi", "Siti"]);
    const byHireDateDesc = await ctx.useCases.employees.list({ page: 1, pageSize: 10, sort: "hireDate", order: "desc" });
    expect(byHireDateDesc.items.map((item) => item.firstName)).toEqual(["Siti", "Budi"]);
    const byHireDateAsc = await ctx.useCases.employees.list({ page: 1, pageSize: 10, sort: "hireDate", order: "asc" });
    expect(byHireDateAsc.items.map((item) => item.firstName)).toEqual(["Budi", "Siti"]);
    const search = await ctx.useCases.employees.list({ page: 1, pageSize: 10, search: "budi" });
    expect(search.total).toBe(1);
    expect(search.items[0]?.employeeCode).toBe("EMP-0001");
    const typeFilter = await ctx.useCases.employees.list({ page: 1, pageSize: 10, employmentType: "part_time" });
    expect(typeFilter.total).toBe(0);
    const statusFilter = await ctx.useCases.employees.list({ page: 1, pageSize: 10, status: "active" });
    expect(statusFilter.total).toBe(2);
  });

  it("paginates results", async () => {
    for (let index = 0; index < 5; index += 1) {
      await ctx.useCases.employees.create({
        ...baseEmployee,
        email: `employee${index}@example.com`,
        departmentId: department.id,
      });
    }
    const pageOne = await ctx.useCases.employees.list({ page: 1, pageSize: 2 });
    const pageTwo = await ctx.useCases.employees.list({ page: 2, pageSize: 2 });
    expect(pageOne.items).toHaveLength(2);
    expect(pageTwo.items).toHaveLength(2);
    const pageThree = await ctx.useCases.employees.list({ page: 3, pageSize: 2 });
    expect(pageThree.items).toHaveLength(1);
  });

  it("updates a subset of fields and normalizes emails", async () => {
    const employee = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    const updated = await ctx.useCases.employees.update(employee.id, {
      jobTitle: "Senior Engineer",
      email: "  BUDI.SANTOSO@Example.com ",
      salary: 18_000_000,
    });
    expect(updated.jobTitle).toBe("Senior Engineer");
    expect(updated.email).toBe("budi.santoso@example.com");
    expect(updated.salary).toBe(18_000_000);
  });

  it("terminates softly and blocks double termination", async () => {
    const employee = await ctx.useCases.employees.create({ ...baseEmployee, departmentId: department.id });
    const terminated = await ctx.useCases.employees.terminate(employee.id);
    expect(terminated.status).toBe("terminated");
    const row = await ctx.employeeRepository.findById(employee.id);
    expect(row?.status).toBe("terminated");
    await expect(ctx.useCases.employees.terminate(employee.id)).rejects.toThrow(InvalidStateError);
    await expect(ctx.useCases.employees.terminate("99999999-9999-4999-8999-999999999999")).rejects.toThrow(NotFoundError);
  });
});
