import { randomUUID } from "node:crypto";

import { validateDepartmentDescription, validateDepartmentName, type Department } from "../domain/department.js";
import { ConflictError, NotFoundError } from "../domain/errors.js";
import type {
  DepartmentRepository,
  DepartmentWithEmployeeCount,
  EmployeeRepository,
} from "./repositories.js";

export interface DepartmentListQuery {
  page: number;
  pageSize: number;
  search?: string | undefined;
}

export interface DepartmentListPage {
  items: DepartmentWithEmployeeCount[];
  total: number;
  page: number;
  pageSize: number;
}

export type CreateDepartmentInput = {
  name: string;
  description: string | null | undefined;
};

export type UpdateDepartmentInput = {
  name?: string;
  description?: string | null;
};

export interface DepartmentUseCase {
  list(query: DepartmentListQuery): Promise<DepartmentListPage>;
  get(id: string): Promise<DepartmentWithEmployeeCount>;
  create(input: CreateDepartmentInput): Promise<DepartmentWithEmployeeCount>;
  update(id: string, input: UpdateDepartmentInput): Promise<DepartmentWithEmployeeCount>;
  delete(id: string): Promise<void>;
}

export function createDepartmentUseCase(
  departments: DepartmentRepository,
  employees: EmployeeRepository,
): DepartmentUseCase {
  return {
    async list({ page, pageSize, search }) {
      const offset = (page - 1) * pageSize;
      const { rows, total } = await departments.findPage({ search, limit: pageSize, offset });
      return { items: rows, total, page, pageSize };
    },

    async get(id) {
      const department = await departments.findByIdWithEmployeeCount(id);
      if (department === null) {
        throw new NotFoundError(`Department ${id} does not exist`);
      }
      return department;
    },

    async create(input) {
      const name = validateDepartmentName(input.name ?? "");
      if (await departments.existsByName(name)) {
        throw new ConflictError(`A department named "${name}" already exists`);
      }
      const department: Department = {
        id: randomUUID(),
        name,
        description: validateDepartmentDescription(input.description),
        createdAt: new Date().toISOString(),
      };
      await departments.insert(department);
      return { ...department, employeeCount: 0 };
    },

    async update(id, input) {
      const existing = await departments.findById(id);
      if (existing === null) {
        throw new NotFoundError(`Department ${id} does not exist`);
      }
      const name = input.name === undefined ? existing.name : validateDepartmentName(input.name);
      const description =
        input.description === undefined ? existing.description : validateDepartmentDescription(input.description);
      if (name !== existing.name && (await departments.existsByName(name))) {
        throw new ConflictError(`A department named "${name}" already exists`);
      }
      const updated = await departments.update(id, { name, description });
      if (updated === null) {
        throw new NotFoundError(`Department ${id} does not exist`);
      }
      const count = await employees.countByDepartment(id);
      return { ...updated, employeeCount: count };
    },

    async delete(id) {
      const department = await departments.findById(id);
      if (department === null) {
        throw new NotFoundError(`Department ${id} does not exist`);
      }
      const count = await employees.countByDepartment(id);
      if (count > 0) {
        throw new ConflictError(`Department "${department.name}" cannot be deleted because ${count} employee(s) still belong to it`);
      }
      const deleted = await departments.deleteById(id);
      if (!deleted) {
        throw new NotFoundError(`Department ${id} does not exist`);
      }
    },
  };
}
