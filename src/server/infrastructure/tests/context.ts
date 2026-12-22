import { createDashboardUseCase } from "../../application/dashboard.usecase.js";
import { createDepartmentUseCase } from "../../application/department.usecase.js";
import { createEmployeeUseCase } from "../../application/employee.usecase.js";
import { createLeaveRequestUseCase } from "../../application/leave-request.usecase.js";
import { openDatabase } from "../sqlite.js";
import { runMigrations } from "../migrations.js";
import { SqliteDepartmentRepository } from "../department.repository.js";
import { SqliteEmployeeRepository } from "../employee.repository.js";
import { SqliteLeaveRequestRepository } from "../leave-request.repository.js";

export interface TestContext {
  db: ReturnType<typeof openDatabase>;
  departmentRepository: SqliteDepartmentRepository;
  employeeRepository: SqliteEmployeeRepository;
  leaveRequestRepository: SqliteLeaveRequestRepository;
  useCases: {
    departments: ReturnType<typeof createDepartmentUseCase>;
    employees: ReturnType<typeof createEmployeeUseCase>;
    leaveRequests: ReturnType<typeof createLeaveRequestUseCase>;
    dashboard: ReturnType<typeof createDashboardUseCase>;
  };
}

export function buildTestContext(): TestContext {
  const db = openDatabase(":memory:");
  runMigrations(db);
  const departmentRepository = new SqliteDepartmentRepository(db);
  const employeeRepository = new SqliteEmployeeRepository(db);
  const leaveRequestRepository = new SqliteLeaveRequestRepository(db);
  return {
    db,
    departmentRepository,
    employeeRepository,
    leaveRequestRepository,
    useCases: {
      departments: createDepartmentUseCase(departmentRepository, employeeRepository),
      employees: createEmployeeUseCase(employeeRepository, departmentRepository),
      leaveRequests: createLeaveRequestUseCase(employeeRepository, leaveRequestRepository),
      dashboard: createDashboardUseCase(departmentRepository, employeeRepository, leaveRequestRepository),
    },
  };
}

