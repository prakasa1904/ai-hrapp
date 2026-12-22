import type { DatabaseSync } from "node:sqlite";

import type { DepartmentRepository, DepartmentHeadcount, DepartmentWithEmployeeCount } from "../application/repositories.js";
import type { Department } from "../domain/department.js";

type Row = Record<string, string | number | bigint | null>;

export class SqliteDepartmentRepository implements DepartmentRepository {
  constructor(private readonly database: DatabaseSync) {}

  async findPage(params: { search: string | undefined; limit: number; offset: number }): Promise<{
    rows: DepartmentWithEmployeeCount[];
    total: number;
  }> {
    const like = params.search ? `%${params.search.trim().toLowerCase()}%` : null;
    const where = like ? "AND (LOWER(d.name) LIKE ? OR LOWER(d.description) LIKE ?)" : "";
    const bindForTotal: Array<string | number> = like ? [like, like] : [];
    const totalRow = this.database
      .prepare(`SELECT COUNT(DISTINCT d.id) AS total FROM departments d ${where}`)
      .get(...bindForTotal) as Row;
    const rows = this.database
      .prepare(
        `SELECT d.id, d.name, d.description, d.created_at,
                COUNT(e.id) AS employee_count
           FROM departments d
           LEFT JOIN employees e ON e.department_id = d.id
           ${where}
          GROUP BY d.id
          ORDER BY d.name
          LIMIT ? OFFSET ?`,
      )
      .all(...(like ? [...bindForTotal, params.limit, params.offset] : [params.limit, params.offset])) as Row[];
    return {
      rows: rows.map(toDepartmentWithEmployeeCount),
      total: toInteger(totalRow.total),
    };
  }

  async findById(id: string): Promise<Department | null> {
    const row = this.database
      .prepare("SELECT id, name, description, created_at FROM departments WHERE id = ?")
      .get(id) as Row | undefined;
    return row === undefined ? null : toDepartment(row);
  }

  async findByIdWithEmployeeCount(id: string): Promise<DepartmentWithEmployeeCount | null> {
    const row = this.database
      .prepare(
        `SELECT d.id, d.name, d.description, d.created_at, COUNT(e.id) AS employee_count
           FROM departments d
           LEFT JOIN employees e ON e.department_id = d.id
          WHERE d.id = ?
          GROUP BY d.id`,
      )
      .get(id) as Row | undefined;
    return row === undefined ? null : toDepartmentWithEmployeeCount(row);
  }

  async existsByName(name: string): Promise<boolean> {
    const row = this.database
      .prepare("SELECT 1 AS found FROM departments WHERE LOWER(name) = LOWER(?) LIMIT 1")
      .get(name) as
      | Row
      | undefined;
    return row !== undefined;
  }

  async insert(department: Department): Promise<void> {
    this.database
      .prepare("INSERT INTO departments (id, name, description, created_at) VALUES (?, ?, ?, ?)")
      .run(department.id, department.name, department.description, department.createdAt);
  }

  async update(id: string, patch: { name?: string; description: string | null }): Promise<Department | null> {
    const row = this.database
      .prepare("UPDATE departments SET name = ?, description = ? WHERE id = ? RETURNING id, name, description, created_at")
      .get(patch.name ?? "", patch.description, id) as Row | undefined;
    return row === undefined ? null : toDepartment(row);
  }

  async deleteById(id: string): Promise<boolean> {
    const result = this.database.prepare("DELETE FROM departments WHERE id = ?").run(id);
    return result.changes > 0;
  }

  async headcountByDepartment(): Promise<DepartmentHeadcount[]> {
    const rows = this.database
      .prepare(
        `SELECT d.id AS department_id, d.name AS department_name, COUNT(e.id) AS employee_count
           FROM departments d
           LEFT JOIN employees e ON e.department_id = d.id
          GROUP BY d.id
          HAVING COUNT(e.id) > 0
          ORDER BY d.name`,
      )
      .all() as Row[];
    return rows.map((row) => ({
      departmentId: String(row.department_id),
      departmentName: String(row.department_name),
      employeeCount: toInteger(row.employee_count),
    }));
  }
}

function toDepartment(row: Row): Department {
  return {
    id: String(row.id),
    name: String(row.name),
    description: row.description === null ? null : String(row.description),
    createdAt: String(row.created_at),
  };
}

function toDepartmentWithEmployeeCount(row: Row): DepartmentWithEmployeeCount {
  return { ...toDepartment(row), employeeCount: toInteger(row.employee_count) };
}

function toInteger(value: string | number | bigint | null | undefined): number {
  return value === null || value === undefined ? 0 : Number(value);
}
