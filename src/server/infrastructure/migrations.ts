import type { DatabaseSync } from "node:sqlite";

interface Migration {
  version: number;
  up: string;
  description: string;
}

const SCHEMA_MIGRATIONS_TABLE = "schema_migrations";

const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    description: "Initial schema: departments, employees, leave_requests",
    up: `
      CREATE TABLE departments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        description TEXT,
        created_at TEXT NOT NULL
      );

      CREATE TABLE employees (
        id TEXT PRIMARY KEY,
        employee_code TEXT NOT NULL UNIQUE,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        phone TEXT,
        job_title TEXT NOT NULL,
        department_id TEXT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
        manager_id TEXT REFERENCES employees(id) ON DELETE SET NULL,
        employment_type TEXT NOT NULL,
        status TEXT NOT NULL,
        hire_date TEXT NOT NULL,
        salary INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE leave_requests (
        id TEXT PRIMARY KEY,
        employee_id TEXT NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
        type TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        days INTEGER NOT NULL,
        reason TEXT,
        status TEXT NOT NULL,
        reviewed_at TEXT,
        review_note TEXT,
        created_at TEXT NOT NULL
      );

      CREATE INDEX idx_employees_email ON employees(email);
      CREATE INDEX idx_employees_department_id ON employees(department_id);
      CREATE INDEX idx_employees_status ON employees(status);
      CREATE INDEX idx_employees_manager_id ON employees(manager_id);
      CREATE INDEX idx_leave_requests_employee_id ON leave_requests(employee_id);
      CREATE INDEX idx_leave_requests_status ON leave_requests(status);
      CREATE INDEX idx_leave_requests_start_date ON leave_requests(start_date);
    `,
  },
];

export function currentSchemaVersion(database: DatabaseSync): number {
  const row = database.prepare(`SELECT MAX(version) AS version FROM ${SCHEMA_MIGRATIONS_TABLE}`).get() as
    | Record<string, string | number | bigint | null>
    | undefined;
  if (row === undefined || row.version === null) {
    return 0;
  }
  return Number(row.version);
}

export function runMigrations(database: DatabaseSync): number {
  database.exec(`
    CREATE TABLE IF NOT EXISTS ${SCHEMA_MIGRATIONS_TABLE} (
      version INTEGER PRIMARY KEY
    );
  `);
  const appliedVersion = currentSchemaVersion(database);
  const pending = MIGRATIONS.filter((migration) => migration.version > appliedVersion);
  if (pending.length === 0) {
    return appliedVersion;
  }
  const insertVersion = database.prepare(`INSERT INTO ${SCHEMA_MIGRATIONS_TABLE}(version) VALUES (?)`);
  for (const migration of pending) {
    database.exec("BEGIN");
    database.exec(migration.up);
    insertVersion.run(migration.version);
    database.exec("COMMIT");
    console.log(`Applied migration ${migration.version}: ${migration.description}`);
  }
  return pending[pending.length - 1]?.version ?? appliedVersion;
}
