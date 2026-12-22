import { mkdir } from "node:fs/promises";
import path from "node:path";

import { createDashboardUseCase } from "./application/dashboard.usecase.js";
import { createDepartmentUseCase } from "./application/department.usecase.js";
import { createEmployeeUseCase } from "./application/employee.usecase.js";
import { createLeaveRequestUseCase } from "./application/leave-request.usecase.js";
import { createApp } from "./interface/http/app.js";
import { createPeopleHubServer } from "./interface/http/server.js";
import { SqliteDepartmentRepository } from "./infrastructure/department.repository.js";
import { SqliteEmployeeRepository } from "./infrastructure/employee.repository.js";
import { SqliteLeaveRequestRepository } from "./infrastructure/leave-request.repository.js";
import { runMigrations } from "./infrastructure/migrations.js";
import { openDatabase } from "./infrastructure/sqlite.js";
import { seedIfEmpty } from "./infrastructure/seed.js";

const isDevelopment = process.env.NODE_ENV !== "production";
const port = Number(process.env.PORT ?? 3100);
const rootDirectory = process.cwd();

await mkdir(path.join(rootDirectory, "data"), { recursive: true });
const database = openDatabase(path.join(rootDirectory, "data", "hr.db"));
runMigrations(database);
seedIfEmpty(database);

const departmentRepository = new SqliteDepartmentRepository(database);
const employeeRepository = new SqliteEmployeeRepository(database);
const leaveRequestRepository = new SqliteLeaveRequestRepository(database);

const app = createApp({
  dashboard: createDashboardUseCase(departmentRepository, employeeRepository, leaveRequestRepository),
  departments: createDepartmentUseCase(departmentRepository, employeeRepository),
  employees: createEmployeeUseCase(employeeRepository, departmentRepository),
  leaveRequests: createLeaveRequestUseCase(employeeRepository, leaveRequestRepository),
});

const server = createPeopleHubServer({
  app,
  port,
  dev: isDevelopment,
  staticRoot: path.join(rootDirectory, "dist", "client"),
});

server.listen();
