import { describe, expect, it } from "vitest";

import { openDatabase } from "../sqlite.js";
import { runMigrations } from "../migrations.js";
import { seedIfEmpty } from "../seed.js";

describe("seedIfEmpty", () => {
  it("seeds departments, employees and leave requests on an empty database", () => {
    const db = openDatabase(":memory:");
    try {
      runMigrations(db);
      seedIfEmpty(db);
      const count = (table: string) => Number(db.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.total ?? 0);
      expect(count("departments")).toBe(6);
      expect(count("employees")).toBe(48);
      expect(count("leave_requests")).toBe(25);
      const statuses = db.prepare("SELECT status, COUNT(*) AS total FROM leave_requests GROUP BY status").all() as Array<Record<string, string | number | bigint>>;
      const byStatus = new Map(statuses.map((row) => [String(row.status), Number(row.total)]));
      expect(byStatus.get("approved")).toBeGreaterThan(0);
      expect(byStatus.get("pending")).toBeGreaterThan(0);
      expect(byStatus.get("rejected")).toBeGreaterThan(0);
      expect(byStatus.get("cancelled")).toBeGreaterThan(0);
    } finally {
      db.close();
    }
  });

  it("does not seed twice", () => {
    const db = openDatabase(":memory:");
    try {
      runMigrations(db);
      seedIfEmpty(db);
      seedIfEmpty(db);
      const employees = Number(db.prepare("SELECT COUNT(*) AS total FROM employees").get()?.total ?? 0);
      expect(employees).toBe(48);
    } finally {
      db.close();
    }
  });

  it("seeds leave requests that cover today", () => {
    const db = openDatabase(":memory:");
    try {
      runMigrations(db);
      seedIfEmpty(db);
      const today = new Date().toISOString().slice(0, 10);
      const row = db
        .prepare("SELECT COUNT(*) AS total FROM leave_requests WHERE status = 'approved' AND start_date <= ? AND end_date >= ?")
        .get(today, today) as Record<string, number | bigint> | null | undefined;
      expect(Number(row?.total ?? 0)).toBeGreaterThan(0);
    } finally {
      db.close();
    }
  });
});
