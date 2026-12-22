import type { DatabaseSync } from "node:sqlite";

import type {
  LeaveRequestFilter,
  LeaveRequestRepository,
  LeaveRequestWithEmployeeName,
} from "../application/repositories.js";
import type { LeaveRequest, LeaveStatus } from "../domain/leave-request.js";

type Row = Record<string, string | number | bigint | null>;

export class SqliteLeaveRequestRepository implements LeaveRequestRepository {
  constructor(private readonly database: DatabaseSync) {}

  async findPage(filter: LeaveRequestFilter, limit: number, offset: number): Promise<{
    rows: LeaveRequestWithEmployeeName[];
    total: number;
  }> {
    const conditions: string[] = [];
    const bind: Array<string | number> = [];
    if (filter.status !== undefined) {
      conditions.push("lr.status = ?");
      bind.push(filter.status);
    }
    if (filter.employeeId !== undefined) {
      conditions.push("lr.employee_id = ?");
      bind.push(filter.employeeId);
    }
    if (filter.type !== undefined) {
      conditions.push("lr.type = ?");
      bind.push(filter.type);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const totalRow = this.database
      .prepare(`SELECT COUNT(*) AS total FROM leave_requests lr ${where}`)
      .get(...bind) as Row;
    const rows = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at,
                e.first_name || ' ' || e.last_name AS employee_name
           FROM leave_requests lr
           JOIN employees e ON e.id = lr.employee_id
           ${where}
          ORDER BY lr.created_at DESC, lr.id DESC
          LIMIT ? OFFSET ?`,
      )
      .all(...bind, limit, offset) as Row[];
    return { rows: rows.map(toLeaveRequestWithEmployeeName), total: toInteger(totalRow.total) };
  }

  async findById(id: string): Promise<LeaveRequest | null> {
    const row = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at
           FROM leave_requests lr
          WHERE lr.id = ?`,
      )
     .get(id) as Row | undefined;
   return row === undefined ? null : toLeaveRequest(row);
 }

  async findByIdWithRelations(id: string): Promise<LeaveRequestWithEmployeeName | null> {
    const row = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at,
                e.first_name || ' ' || e.last_name AS employee_name
           FROM leave_requests lr
           JOIN employees e ON e.id = lr.employee_id
          WHERE lr.id = ?`,
      )
      .get(id) as Row | undefined;
    return row === undefined ? null : toLeaveRequestWithEmployeeName(row);
  }

  async findOverlappingActive(
    employeeId: string,
    startDate: string,
    endDate: string,
  ): Promise<LeaveRequestWithEmployeeName[]> {
    const rows = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at,
                e.first_name || ' ' || e.last_name AS employee_name
           FROM leave_requests lr
           JOIN employees e ON e.id = lr.employee_id
          WHERE lr.employee_id = ?
            AND lr.status IN ('pending', 'approved')
            AND lr.start_date <= ?
            AND lr.end_date >= ?
          ORDER BY lr.start_date`,
      )
      .all(employeeId, endDate, startDate) as Row[];
    return rows.map(toLeaveRequestWithEmployeeName);
  }

  async countPending(): Promise<number> {
    const row = this.database
      .prepare("SELECT COUNT(*) AS total FROM leave_requests WHERE status = 'pending'")
      .get() as Row;
    return toInteger(row.total);
  }

  async findCoveringDate(dateIso: string): Promise<LeaveRequestWithEmployeeName[]> {
    const rows = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at,
                e.first_name || ' ' || e.last_name AS employee_name
           FROM leave_requests lr
           JOIN employees e ON e.id = lr.employee_id
          WHERE lr.status = 'approved'
            AND lr.start_date <= ?
            AND lr.end_date >= ?
          ORDER BY lr.start_date, lr.id`,
      )
      .all(dateIso, dateIso) as Row[];
    return rows.map(toLeaveRequestWithEmployeeName);
  }

  async findUpcomingApproved(fromDateIso: string, limit: number): Promise<LeaveRequestWithEmployeeName[]> {
    const rows = this.database
      .prepare(
        `SELECT lr.id, lr.employee_id, lr.type, lr.start_date, lr.end_date, lr.days,
                lr.reason, lr.status, lr.reviewed_at, lr.review_note, lr.created_at,
                e.first_name || ' ' || e.last_name AS employee_name
           FROM leave_requests lr
           JOIN employees e ON e.id = lr.employee_id
          WHERE lr.status = 'approved' AND lr.start_date >= ?
          ORDER BY lr.start_date, lr.id
          LIMIT ?`,
      )
      .all(fromDateIso, limit) as Row[];
    return rows.map(toLeaveRequestWithEmployeeName);
  }

  async insert(leaveRequest: LeaveRequest): Promise<void> {
    this.database
      .prepare(
        `INSERT INTO leave_requests
           (id, employee_id, type, start_date, end_date, days, reason, status, reviewed_at, review_note, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        leaveRequest.id,
        leaveRequest.employeeId,
        leaveRequest.type,
        leaveRequest.startDate,
        leaveRequest.endDate,
        leaveRequest.days,
        leaveRequest.reason,
        leaveRequest.status,
        leaveRequest.reviewedAt,
        leaveRequest.reviewNote,
        leaveRequest.createdAt,
      );
  }

  async updateById(
    id: string,
    patch: { status: LeaveStatus; reviewedAt: string; reviewNote: string | null },
  ): Promise<LeaveRequest | null> {
    const row = this.database
      .prepare(
        `UPDATE leave_requests
            SET status = ?, reviewed_at = ?, review_note = ?
          WHERE id = ?
          RETURNING id, employee_id, type, start_date, end_date, days, reason, status, reviewed_at, review_note, created_at`,
      )
      .get(patch.status, patch.reviewedAt, patch.reviewNote, id) as Row | undefined;
    return row === undefined ? null : toLeaveRequest(row);
  }
}

function toLeaveRequest(row: Row): LeaveRequest {
  return {
    id: String(row.id),
    employeeId: String(row.employee_id),
    type: String(row.type) as LeaveRequest["type"],
    startDate: String(row.start_date),
    endDate: String(row.end_date),
    days: toInteger(row.days),
    reason: row.reason === null ? null : String(row.reason),
    status: String(row.status) as LeaveRequest["status"],
    reviewedAt: row.reviewed_at === null ? null : String(row.reviewed_at),
    reviewNote: row.review_note === null ? null : String(row.review_note),
    createdAt: String(row.created_at),
  };
}

function toLeaveRequestWithEmployeeName(row: Row): LeaveRequestWithEmployeeName {
  return { ...toLeaveRequest(row), employeeName: String(row.employee_name) };
}

function toInteger(value: string | number | bigint | null | undefined): number {
  return value === null || value === undefined ? 0 : Number(value);
}
