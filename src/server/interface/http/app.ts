import { Hono } from "hono";

import type { DashboardUseCase } from "../../application/dashboard.usecase.js";
import type { DepartmentUseCase } from "../../application/department.usecase.js";
import type { EmployeeUseCase } from "../../application/employee.usecase.js";
import type { LeaveRequestUseCase } from "../../application/leave-request.usecase.js";
import type { ErrorResponse } from "../../../shared/contracts/health.js";
import { notFoundBody, onErrorHandler } from "./errors.js";
import { dashboardRoute } from "./routes/dashboard.route.js";
import { departmentRoutes } from "./routes/departments.route.js";
import { employeeRoutes } from "./routes/employees.route.js";
import { healthRoute } from "./routes/health.route.js";
import { leaveRequestRoutes } from "./routes/leave-requests.route.js";

export interface AppUseCases {
  dashboard: DashboardUseCase;
  departments: DepartmentUseCase;
  employees: EmployeeUseCase;
  leaveRequests: LeaveRequestUseCase;
}

export function createApp(useCases: AppUseCases): Hono {
  const app = new Hono();

  app.use("*", async (c, next) => {
    const startedAt = performance.now();
    await next();
    const status = c.res.status;
    const durationMs = Math.round(performance.now() - startedAt);
    console.log(`${c.req.method} ${c.req.path} ${status} ${durationMs}ms`);
  });

  const api = new Hono();
  api.route("/health", healthRoute());
  api.route("/dashboard", dashboardRoute(useCases.dashboard));
  api.route("/departments", departmentRoutes(useCases.departments));
  api.route("/employees", employeeRoutes(useCases.employees));
  api.route("/leave-requests", leaveRequestRoutes(useCases.leaveRequests));
  app.route("/api", api);

  app.notFound((c) => c.json(notFoundBody() satisfies ErrorResponse, 404));
  app.onError(onErrorHandler);

  return app;
}
