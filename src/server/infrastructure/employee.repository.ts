import type { DatabaseSync } from "node:sqlite";

import type {
  EmployeeListFilters,
  EmployeePatch,
  EmployeeRepository,
  EmployeeWithRelations,
} from "../application/repositories.js";
import type { Employee } from "../domain/employee.js";

type Row = Record<string, string | number | bigint | null>;

const EMPLOYEE_SELECT_COLUMNS = `e.id, e.employee_code, e.first_name, e.last_name, e.email, e.phone, e.job_title,
  e.department_id, e.manager_id, e.employment_type, e.status, e.hire_date, e.salary, e.created_at, e.updated_at`;

const EMPLOYEE_ALL_COLUMNS = `id, employee_code, first_name, last_name, email, phone, job_title,
  department_id, manager_id, employment_type, status, hire_date, salary, created_at, updated_at`;

const SORT_COLUMNS: Record<EmployeeListFilters["sort"], string> = {
  name: "LOWER(e.first_name || ' ' || e.last_name)",
  hireDate: "e.hire_date",
  jobTitle: "LOWER(e.job_title)",
};

export class SqliteEmployeeRepository implements EmployeeRepository {
  constructor(private readonly database: DatabaseSync) {}

  async findPage(filters: EmployeeListFilters, limit: number, offset: number): Promise<{ rows: Employee[]; total: number }> {
    const conditions: string[] = [];
    const bind: Array<string | number> = [];
    if (filters.search !== undefined && filters.search.trim() !== "") {
      const like = `%${filters.search.trim().toLowerCase()}%`;
      conditions.push(
        "(LOWER(e.first_name) LIKE ? OR LOWER(e.last_name) LIKE ? OR LOWER(e.email) LIKE ? OR LOWER(e.employee_code) LIKE ?)",
      );
      bind.push(like, like, like, like);
    }
    if (filters.departmentId !== undefined) {
      conditions.push("e.department_id = ?");
      bind.push(filters.departmentId);
    }
    if (filters.status !== undefined) {
      conditions.push("e.status = ?");
      bind.push(filters.status);
    }
    if (filters.employmentType !== undefined) {
      conditions.push("e.employment_type = ?");
      bind.push(filters.employmentType);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const totalRow = this.database
      .prepare(`SELECT COUNT(*) AS total FROM employees e ${where}`)
      .get(...bind) as Row;
    const direction = filters.order === "desc" ? "DESC" : "ASC";
    const rows = this.database
      .prepare(
        `SELECT ${EMPLOYEE_SELECT_COLUMNS}
           FROM employees e
           ${where}
          ORDER BY ${SORT_COLUMNS[filters.sort]} ${direction}, e.id ASC
          LIMIT ? OFFSET ?`,
      )
      .all(...bind, limit, offset) as Row[];
    return { rows: rows.map(toEmployee), total: toInteger(totalRow.total) };
  }

  async findById(id: string): Promise<Employee | null> {
    const row = this.database.prepare(`SELECT ${EMPLOYEE_SELECT_COLUMNS} FROM employees e WHERE e.id = ?`).get(id) as
      | Row
      | undefined;
    return row === undefined ? null : toEmployee(row);
  }

  async findByIdWithRelations(id: string): Promise<EmployeeWithRelations | null> {
    const row = this.database
      .prepare(
        `SELECT ${EMPLOYEE_SELECT_COLUMNS},
                d.name AS department_name,
                m.first_name || ' ' || m.last_name AS manager_name
           FROM employees e
           LEFT JOIN departments d ON d.id = e.department_id
           LEFT JOIN employees m ON m.id = e.manager_id
          WHERE e.id = ?`,
      )
      .get(id) as Row | undefined;
    return row === undefined
      ? null
      : {
          ...toEmployee(row),
          departmentName: row.department_name === null ? null : String(row.department_name),
          managerName: row.manager_name === null ? null : String(row.manager_name),
        };
  }

  async existsByEmail(email: string, excludeId?: string): Promise<boolean> {
    const conditions: string[] = ["email = ?"];
    const bind: Array<string | number> = [email];
    if (excludeId !== undefined) {
      conditions.push("id != ?");
      bind.push(excludeId);
    }
    const row = this.database
      .prepare(`SELECT 1 AS found FROM employees WHERE ${conditions.join(" AND ")} LIMIT 1`)
      .get(...bind) as Row | undefined;
    return row !== undefined;
  }

  async nextEmployeeCode(): Promise<string> {
    const row = this.database
      .prepare("SELECT COALESCE(MAX(CAST(SUBSTR(employee_code, 5) AS INTEGER)), 0) AS max_code FROM employees")
      .get() as Row;
    const next = toInteger(row.max_code) + 1;
    return `EMP-${String(next).padStart(4, "0")}`;
  }

  async insert(employee: Employee): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO employees
           (id, employee_code, first_name, last_name, email, phone, job_title, department_id,
            manager_id, employment_type, status, hire_date, salary, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        employee.id,
        employee.employeeCode,
        employee.firstName,
        employee.lastName,
        employee.email,
        employee.phone,
        employee.jobTitle,
        employee.departmentId,
        employee.managerId,
        employee.employmentType,
        employee.status,
        employee.hireDate,
        employee.salary,
        employee.createdAt,
        employee.updatedAt,
      );
  }

  async updateById(id: string, patch: EmployeePatch): Promise<Employee | null> {
    const assignments = buildAssignments(patch);
    const row = this.database
      .prepare(
        `UPDATE employees
            SET ${assignments.columns.join(", ")}, updated_at = ?
          WHERE id = ?
          RETURNING ${EMPLOYEE_ALL_COLUMNS}`,
      )
      .get(...assignments.values, new Date().toISOString(), id) as Row | undefined;
    return row === undefined ? null : toEmployee(row);
  }

  async countByDepartment(departmentId: string): Promise<number> {
    const row = this.database
      .prepare("SELECT COUNT(*) AS total FROM employees WHERE department_id = ?")
      .get(departmentId) as Row;
    return toInteger(row.total);
  }

  async headcountByStatus(): Promise<Record<Employee["status"], number>> {
    const rows = this.database
      .prepare("SELECT status, COUNT(*) AS total FROM employees GROUP BY status")
      .all() as Row[];
    const counts = new Map<string, number>();
    for (const row of rows) {
      counts.set(String(row.status), toInteger(row.total));
    }
    return {
      active: counts.get("active") ?? 0,
      on_leave: counts.get("on_leave") ?? 0,
      terminated: counts.get("terminated") ?? 0,
    };
  }

  async countHiredSince(dateIso: string): Promise<number> {
    const row = this.database
      .prepare("SELECT COUNT(*) AS total FROM employees WHERE hire_date >= ?")
      .get(dateIso) as Row;
    return toInteger(row.total);
  }
}

function buildAssignments(patch: EmployeePatch): { columns: string[]; values: Array<string | number | null> } {
  const columns: string[] = [];
  const values: Array<string | number | null> = [];
  const entries: Array<[column: string, value: string | number | null]> = [];
  if (patch.firstName !== undefined) entries.push(["first_name", patch.firstName]);
  if (patch.lastName !== undefined) entries.push(["last_name", patch.lastName]);
  if (patch.email !== undefined) entries.push(["email", patch.email]);
  if (patch.phone !== undefined) entries.push(["phone", patch.phone]);
  if (patch.jobTitle !== undefined) entries.push(["job_title", patch.jobTitle]);
  if (patch.departmentId !== undefined) entries.push(["department_id", patch.departmentId]);
  if (patch.managerId !== undefined) entries.push(["manager_id", patch.managerId]);
  if (patch.employmentType !== undefined) entries.push(["employment_type", patch.employmentType]);
  if (patch.status !== undefined) entries.push(["status", patch.status]);
  if (patch.hireDate !== undefined) entries.push(["hire_date", patch.hireDate]);
  if (patch.salary !== undefined) entries.push(["salary", patch.salary]);
  for (const [column, value] of entries) {
    columns.push(`${column} = ?`);
    values.push(value);
  }
  return { columns, values };
}

function toEmployee(row: Row): Employee {
  return {
    id: String(row.id),
    employeeCode: String(row.employee_code),
    firstName: String(row.first_name),
    lastName: String(row.last_name),
    email: String(row.email),
    phone: row.phone === null ? null : String(row.phone),
    jobTitle: String(row.job_title),
    departmentId: String(row.department_id),
    managerId: row.manager_id === null ? null : String(row.manager_id),
    employmentType: String(row.employment_type) as Employee["employmentType"],
    status: String(row.status) as Employee["status"],
    hireDate: String(row.hire_date),
    salary: toInteger(row.salary),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function toInteger(value: string | number | bigint | null | undefined): number {
  return value === null || value === undefined ? 0 : Number(value);
}
