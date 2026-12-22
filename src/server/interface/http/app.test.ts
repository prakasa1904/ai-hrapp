import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "./app.js";
import { buildTestContext } from "../../infrastructure/tests/context.js";
import { dashboardResponseSchema } from "../../../shared/contracts/dashboard.contract.js";
import { departmentResponseSchema } from "../../../shared/contracts/department.contract.js";
import {
  employeeListItemSchema,
  employeeResponseSchema,
  listEmployeesResponseSchema,
} from "../../../shared/contracts/employee.contract.js";
import { errorResponseSchema } from "../../../shared/contracts/health.js";
import { leaveRequestResponseSchema } from "../../../shared/contracts/leave-request.contract.js";

type App = ReturnType<typeof createApp>;

describe("GET /api/health", () => {
  it("responds with the ok envelope", async () => {
    const response = await buildApp().request("/api/health");

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers.get("content-type")).toContain("application/json");
  });
});

describe("GET /api/dashboard", () => {
  it("returns the summary envelope", async () => {
    const ctx = buildTestContext();
    await ctx.useCases.departments.create({ name: "Engineering", description: null });
    const response = await buildApp(ctx).request("/api/dashboard");

    expect(response.status).toBe(200);
    const body = dashboardResponseSchema.parse(await response.json());
    expect(body.headcountByStatus).toBeDefined();
    expect(body.headcountByDepartment).toEqual([]);
    expect(body.employeesOnLeaveToday).toEqual([]);
    expect(body.pendingLeaveRequests).toBe(0);
  });
});

describe("Unknown /api routes", () => {
  it("returns the JSON error shape", async () => {
    const response = await buildApp().request("/api/nope");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: { code: "not_found", message: "Resource not found" },
    });
  });
});

describe("POST /api/departments", () => {
  let ctx: ReturnType<typeof buildTestContext>;

  beforeEach(() => {
    ctx = buildTestContext();
  });
  afterEach(() => {
    ctx.db.close();
  });

  it("creates a department with 201", async () => {
    const response = await buildApp(ctx).request("/api/departments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Engineering", description: "Builds things" }),
    });

    expect(response.status).toBe(201);
    expect(departmentResponseSchema.parse(await response.json()).name).toBe("Engineering");
  });

  it("maps duplicate names to 409 and invalid bodies to 422", async () => {
    await ctx.useCases.departments.create({ name: "Finance", description: null });
    const duplicate = await buildApp(ctx).request("/api/departments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "finance" }),
    });
    expect(duplicate.status).toBe(409);
    expect(errorResponseSchema.parse(await duplicate.json()).error.code).toBe("conflict");

    const invalid = await buildApp(ctx).request("/api/departments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "E" }),
    });
    expect(invalid.status).toBe(422);
    expect(errorResponseSchema.parse(await invalid.json()).error.code).toBe("validation_error");

    const malformed = await buildApp(ctx).request("/api/departments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "this is not json",
    });
    expect(malformed.status).toBe(422);
  });
});

describe("Employee and leave-request endpoints", () => {
  let department: Awaited<ReturnType<ReturnType<typeof buildTestContext>["useCases"]["departments"]["create"]>>;
  let ctx: ReturnType<typeof buildTestContext>;

  beforeEach(async () => {
    ctx = buildTestContext();
    department = await ctx.useCases.departments.create({ name: "Engineering", description: null });
  });
  afterEach(() => {
    ctx.db.close();
  });

  async function createEmployeeViaApi(app: App) {
    const response = await app.request("/api/employees", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        firstName: "Budi",
        lastName: "Santoso",
        email: "budi@example.com",
        jobTitle: "Engineer",
        departmentId: department.id,
        employmentType: "full_time",
        hireDate: "2024-03-11",
        salary: 15_000_000,
      }),
    });
    expect(response.status).toBe(201);
    return employeeResponseSchema.parse(await response.json());
  }

  it("creates and terminates an employee, then lists employees", async () => {
    const app = buildApp(ctx);
    const employee = await createEmployeeViaApi(app);
    expect(employee.employeeCode).toBe("EMP-0001");

    const listed = await app.request("/api/employees?page=1&pageSize=5");
    expect(listed.status).toBe(200);
    const body = listEmployeesResponseSchema.parse(await listed.json());
    expect(body.items).toHaveLength(1);
    expect(body.total).toBe(1);

    const getResponse = await app.request(`/api/employees/${employee.id}`);
    expect(getResponse.status).toBe(200);
    expect(employeeResponseSchema.parse(await getResponse.json()).departmentName).toBe("Engineering");

    const terminate = await app.request(`/api/employees/${employee.id}/terminate`, { method: "POST" });
    expect(terminate.status).toBe(200);
    expect(employeeListItemSchema.parse(await terminate.json()).status).toBe("terminated");
    const secondTerminate = await app.request(`/api/employees/${employee.id}/terminate`, { method: "POST" });
    expect(secondTerminate.status).toBe(409);
  });

  it("creates and approves a leave request", async () => {
    const app = buildApp(ctx);
    const employee = await createEmployeeViaApi(app);
    const created = await app.request("/api/leave-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ employeeId: employee.id, type: "annual", startDate: "2026-12-21", endDate: "2026-12-25" }),
    });
    expect(created.status).toBe(201);
    const body = leaveRequestResponseSchema.parse(await created.json());
    expect(body.id.length).toBeGreaterThan(0);

    const overlap = await app.request("/api/leave-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ employeeId: employee.id, type: "sick", startDate: "2026-12-23", endDate: "2026-12-24" }),
    });
    expect(overlap.status).toBe(409);

    const approved = await app.request(`/api/leave-requests/${body.id}/approve`, { method: "POST" });
    expect(approved.status).toBe(200);

    const rejected = await app.request(`/api/leave-requests/${body.id}/reject`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ reviewNote: "Too short" }),
    });
    expect(rejected.status).toBe(409);
  });
});

function buildApp(ctx?: ReturnType<typeof buildTestContext>): App {
  const context = ctx ?? buildTestContext();
  return createApp({
    dashboard: context.useCases.dashboard,
    departments: context.useCases.departments,
    employees: context.useCases.employees,
    leaveRequests: context.useCases.leaveRequests,
  });
}
