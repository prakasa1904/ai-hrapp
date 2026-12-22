import { randomUUID } from "node:crypto";

import {
  assertNotOwnManager,
  employeeDisplayName,
  validateEmail,
  validateEmployeeName,
  validateJobTitle,
  validateSalary,
  type EmploymentStatus,
  type EmploymentType,
  type Employee,
  type NewEmployeeFields,
} from "../domain/employee.js";
import { ConflictError, InvalidStateError, NotFoundError } from "../domain/errors.js";
import type { DepartmentRepository, EmployeePatch, EmployeeRepository } from "./repositories.js";

export interface EmployeeListQuery {
  page: number;
  pageSize: number;
  search?: string;
  departmentId?: string;
  status?: EmploymentStatus;
  employmentType?: EmploymentType;
  sort?: "name" | "hireDate" | "jobTitle";
  order?: "asc" | "desc";
}

export interface EmployeeListPage {
  items: Employee[];
  total: number;
  page: number;
  pageSize: number;
}

export interface EmployeeUseCase {
  list(query: EmployeeListQuery): Promise<EmployeeListPage>;
  get(id: string): Promise<Employee & { departmentName: string | null; managerName: string | null }>;
  create(input: NewEmployeeFields): Promise<Employee>;
  update(id: string, input: Partial<NewEmployeeFields>): Promise<Employee>;
  terminate(id: string): Promise<Employee>;
}

export function createEmployeeUseCase(
  employees: EmployeeRepository,
  departments: DepartmentRepository,
): EmployeeUseCase {
  function buildFields(input: NewEmployeeFields): NewEmployeeFields {
    return {
      firstName: validateEmployeeName(input.firstName, "firstName"),
      lastName: validateEmployeeName(input.lastName, "lastName"),
      email: validateEmail(input.email),
      phone: input.phone === null || input.phone === undefined ? null : input.phone.trim(),
      jobTitle: validateJobTitle(input.jobTitle),
      departmentId: input.departmentId,
      managerId: input.managerId ?? null,
      employmentType: input.employmentType,
      hireDate: input.hireDate,
      salary: validateSalary(input.salary),
    };
  }

  return {
    async list({ page, pageSize, ...filters }) {
      const offset = (page - 1) * pageSize;
      const { rows, total } = await employees.findPage(
        { ...filters, sort: filters.sort ?? "name", order: filters.order ?? "asc" },
        pageSize,
        offset,
      );
      return { items: rows, total, page, pageSize };
    },

    async get(id) {
      const employee = await employees.findByIdWithRelations(id);
      if (employee === null) {
        throw new NotFoundError(`Employee ${id} does not exist`);
      }
      return employee;
    },

    async create(input) {
      const fields = buildFields(input);
      if (await employees.existsByEmail(fields.email)) {
        throw new ConflictError(`An employee with email "${fields.email}" already exists`);
      }
      if (fields.managerId !== null && (await employees.findById(fields.managerId)) === null) {
        throw new NotFoundError(`Manager ${fields.managerId} does not exist`);
      }
      if ((await departments.findById(fields.departmentId)) === null) {
        throw new NotFoundError(`Department ${fields.departmentId} does not exist`);
      }
      const employee: Employee = {
        id: randomUUID(),
        employeeCode: await employees.nextEmployeeCode(),
        ...fields,
        status: "active",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await employees.insert(employee);
      return employee;
    },

    async update(id, input) {
      const existing = await employees.findById(id);
      if (existing === null) {
        throw new NotFoundError(`Employee ${id} does not exist`);
      }
      assertNotOwnManager(id, input.managerId ?? existing.managerId);
      const patch: EmployeePatch = {};
      if (input.firstName !== undefined) {
        patch.firstName = validateEmployeeName(input.firstName, "firstName");
      }
      if (input.lastName !== undefined) {
        patch.lastName = validateEmployeeName(input.lastName, "lastName");
      }
      if (input.jobTitle !== undefined) {
        patch.jobTitle = validateJobTitle(input.jobTitle);
      }
      if (input.salary !== undefined) {
        patch.salary = validateSalary(input.salary);
      }
      if (input.phone !== undefined) {
        patch.phone = input.phone === null ? null : input.phone.trim();
      }
      if (input.email !== undefined) {
        const email = validateEmail(input.email);
        if (email !== existing.email && (await employees.existsByEmail(email, id))) {
          throw new ConflictError(`An employee with email "${email}" already exists`);
        }
        patch.email = email;
      }
      if (input.departmentId !== undefined && input.departmentId !== existing.departmentId) {
        if ((await departments.findById(input.departmentId)) === null) {
          throw new NotFoundError(`Department ${input.departmentId} does not exist`);
        }
        patch.departmentId = input.departmentId;
      }
      if (input.managerId !== undefined) {
        const managerId = input.managerId;
        if (managerId !== null && (await employees.findById(managerId)) === null) {
          throw new NotFoundError(`Manager ${managerId} does not exist`);
        }
        patch.managerId = managerId;
      }
      if (input.employmentType !== undefined) {
        patch.employmentType = input.employmentType;
      }
      if (input.hireDate !== undefined) {
        patch.hireDate = input.hireDate;
      }
      const updated = await employees.updateById(id, patch);
      if (updated === null) {
        throw new NotFoundError(`Employee ${id} does not exist`);
      }
      return updated;
    },

    async terminate(id) {
      const existing = await employees.findById(id);
      if (existing === null) {
        throw new NotFoundError(`Employee ${id} does not exist`);
      }
      if (existing.status === "terminated") {
        throw new InvalidStateError(`Employee ${employeeDisplayName(existing)} is already terminated`);
      }
      const updated = await employees.updateById(id, {
        status: "terminated",
      });
      if (updated === null) {
        throw new NotFoundError(`Employee ${id} does not exist`);
      }
      return updated;
    },
  };
}
