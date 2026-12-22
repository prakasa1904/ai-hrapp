import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

import { addDaysIso, countWeekdays, todayIso } from "../domain/dates.js";
import type { EmploymentStatus, EmploymentType } from "../domain/employee.js";
import type { LeaveStatus, LeaveType } from "../domain/leave-request.js";

interface SeedDepartment {
  name: string;
  description: string;
}

type SeedEmployee = [name: string, title: string, type: EmploymentType, salary: number];

type SeedLeave = [
  employeeIndex: number,
  type: LeaveType,
  startOffset: number,
  endOffset: number,
  status: LeaveStatus,
  reason?: string | null,
];

const DEPARTMENTS: readonly SeedDepartment[] = [
  { name: "Engineering", description: "Builds and operates the product" },
  { name: "Product", description: "Owns roadmap, discovery and delivery" },
  { name: "Design", description: "Crafts the user experience and brand" },
  { name: "People & Culture", description: "Talent, wellbeing and workplace culture" },
  { name: "Finance", description: "Keeps the books and plans for growth" },
  { name: "Sales", description: "Brings new customers in" },
];

const DEPARTMENT_EMPLOYEES: readonly SeedEmployee[][] = [
  [
    ["Budi Santoso", "Head of Engineering", "full_time", 45_000_000],
    ["Siti Rahmawati", "Staff Engineer", "full_time", 18_000_000],
    ["Andi Wijaya", "Senior Frontend Engineer", "full_time", 15_500_000],
    ["Dewi Lestari", "Backend Engineer", "full_time", 14_000_000],
    ["Raka Pratama", "Mobile Engineer", "contract", 12_000_000],
    ["Hana Kimura", "Quality Engineer", "full_time", 13_500_000],
    ["Daniel O'Connor", "Data Engineer", "full_time", 16_500_000],
    ["Emily Zhang", "Junior Engineer", "intern", 5_000_000],
  ],
  [
    ["Ratna Sari Dewi", "Head of Product", "full_time", 38_000_000],
    ["Ezra Putra", "Senior Product Manager", "full_time", 22_000_000],
    ["Fajar Nugroho", "Product Manager", "full_time", 15_000_000],
    ["Maya Lindqvist", "Associate Product Manager", "full_time", 11_000_000],
    ["Kevin Lim", "Product Manager", "full_time", 14_000_000],
    ["Aisyah Putri", "Product Analyst", "part_time", 8_500_000],
    ["Owen Davies", "Product Manager", "full_time", 15_500_000],
    ["Nadia Anggraini", "Product Operations Specialist", "contract", 9_000_000],
  ],
  [
    ["Clara Yosiana", "Head of Design", "full_time", 35_000_000],
    ["Reza Mahardika", "Lead Product Designer", "full_time", 17_000_000],
    ["Annisa Fitria", "UI Designer", "full_time", 10_500_000],
    ["Gabriel Moreau", "UX Researcher", "full_time", 11_500_000],
    ["Intan Puspita Dewi", "Visual Designer", "full_time", 9_500_000],
    ["Liam Murphy", "Motion Designer", "contract", 8_000_000],
    ["Sofia Rahayu", "Junior Designer", "intern", 4_500_000],
    ["Tom Becker", "Design Operations", "part_time", 7_500_000],
  ],
  [
    ["Grace Wibowo", "Head of People", "full_time", 30_000_000],
    ["Andini Kartika", "HR Business Partner", "full_time", 13_000_000],
    ["Brandon Tan", "Talent Acquisition Lead", "full_time", 14_000_000],
    ["Yulia Anggraini", "HR Generalist", "full_time", 9_500_000],
    ["Faisal Rahman", "Compensation Analyst", "contract", 10_000_000],
    ["Mia Johansson", "Recruiter", "part_time", 8_000_000],
    ["Hari Santoso", "HRIS Analyst", "full_time", 10_500_000],
    ["Vera Kusuma", "HR Coordinator", "full_time", 7_000_000],
  ],
  [
    ["Agus Setiawan", "Head of Finance", "full_time", 32_000_000],
    ["Patricia Sari", "Finance Manager", "full_time", 15_000_000],
    ["Dimas Ramadhan", "Senior Accountant", "full_time", 12_000_000],
    ["Eva Kusumawardhani", "Accountant", "full_time", 9_000_000],
    ["Jason Lim", "Financial Analyst", "full_time", 11_000_000],
    ["Rina Oktaviani", "Tax Specialist", "contract", 9_500_000],
    ["Lucas Fernandes", "Finance Analyst", "full_time", 10_500_000],
    ["Dinda Melati", "Accounts Payable", "part_time", 7_000_000],
  ],
  [
    ["Steven Prasetyo", "Head of Sales", "full_time", 28_000_000],
    ["Rachel Amelia", "Sales Director", "full_time", 18_000_000],
    ["Iqbal Prabowo", "Senior Account Executive", "full_time", 12_000_000],
    ["Brenda Kristianti", "Account Executive", "full_time", 9_000_000],
    ["Adrian Gunawan", "Sales Development Rep", "full_time", 8_000_000],
    ["Elena Petrova", "Account Executive", "contract", 8_500_000],
    ["Bayu Sakti", "Sales Operations Specialist", "full_time", 10_000_000],
    ["Yuki Tanaka", "Sales Support Associate", "full_time", 6_500_000],
  ],
];

const ON_LEAVE_EMPLOYEE_INDEXES = new Set([2, 3]);
const TERMINATED_EMPLOYEE_INDEXES = new Set([40, 48]);

const LEAVE_REQUESTS: readonly SeedLeave[] = [
  [3, "annual", -2, 3, "approved", "Family gathering in Bandung"],
  [2, "sick", -1, 1, "approved", null],
  [5, "annual", 5, 9, "approved", "Honeymoon"],
  [10, "annual", 10, 19, "approved", "Product offsite retreat"],
  [15, "parental", 2, 35, "approved", "Welcome our new baby"],
  [12, "sick", -3, -1, "approved", null],
  [22, "unpaid", -6, -2, "approved", "Personal matters"],
  [27, "annual", 1, 2, "approved", null],
  [1, "annual", -30, -24, "rejected", "Peak delivery period"],
  [4, "sick", -8, -8, "rejected", "Attendance log inconsistent"],
  [7, "annual", -12, -10, "rejected", null],
  [23, "unpaid", -20, -18, "rejected", null],
  [38, "annual", 15, 18, "rejected", "Budget freeze"],
  [8, "annual", -40, -35, "cancelled", "Rescheduled to next quarter"],
  [11, "sick", -25, -24, "cancelled", null],
  [18, "parental", -18, -11, "cancelled", "Policy changed"],
  [31, "annual", -10, -9, "cancelled", null],
  [14, "annual", -2, 4, "pending", "Awaiting handover doc"],
  [19, "sick", 4, 4, "pending", null],
  [24, "annual", 12, 14, "pending", null],
  [30, "sick", -3, 0, "pending", null],
  [41, "annual", 20, 27, "pending", "Proposed vacation"],
  [6, "annual", 7, 10, "pending", null],
  [43, "sick", -14, -14, "pending", null],
  [47, "annual", -45, -41, "pending", null],
];

export function seedIfEmpty(database: DatabaseSync): void {
  const countRow = database.prepare("SELECT COUNT(*) AS count FROM departments").get() as
    | Record<string, number | bigint>
    | undefined;
  if (countRow === undefined || Number(countRow.count) > 0) {
    return;
  }
  const now = new Date().toISOString();
  const today = todayIso();
  const insertDepartment = database.prepare("INSERT INTO departments (id, name, description, created_at) VALUES (?, ?, ?, ?)");
  const departmentIds: string[] = [];
  for (const department of DEPARTMENTS) {
    const id = randomUUID();
    insertDepartment.run(id, department.name, department.description, now);
    departmentIds.push(id);
  }
  const insertEmployee = database.prepare(
    `INSERT INTO employees (
      id, employee_code, first_name, last_name, email, phone, job_title,
      department_id, manager_id, employment_type, status, hire_date, salary, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const employeeIds: string[] = [];
  for (const [departmentIndex, employees] of DEPARTMENT_EMPLOYEES.entries()) {
    const departmentId = departmentIds[departmentIndex] ?? "";
    let headEmployeeId: string | null = null;
    for (const seed of employees) {
      const [name, title, type, salary] = seed;
      const employeeId = randomUUID();
      const nameParts = name.split(" ");
      const hireDate = addDaysIso(today, -(((employeeIds.length + 1) * 137) % 2000) - 90);
      let status: EmploymentStatus = "active";
      if (ON_LEAVE_EMPLOYEE_INDEXES.has(employeeIds.length + 1)) {
        status = "on_leave";
      } else if (TERMINATED_EMPLOYEE_INDEXES.has(employeeIds.length + 1)) {
        status = "terminated";
      }
      insertEmployee.run(
        employeeId,
        `EMP-${String(employeeIds.length + 1).padStart(4, "0")}`,
        nameParts[0] ?? "",
        nameParts.slice(1).join(" "),
        `${name.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@peoplehub.example`,
        null,
        title,
        departmentId,
        headEmployeeId,
        type,
        status,
        hireDate,
        salary,
        now,
        now,
      );
      if (headEmployeeId === null) {
        headEmployeeId = employeeId;
      }
      employeeIds.push(employeeId);
    }
  }
  const insertLeaveRequest = database.prepare(
    "INSERT INTO leave_requests (id, employee_id, type, start_date, end_date, days, reason, status, reviewed_at, review_note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  );
  for (const leave of LEAVE_REQUESTS) {
    const [employeeIndex, type, startOffset, endOffset, status, reason] = leave;
    const startDate = addDaysIso(today, startOffset);
    const endDate = addDaysIso(today, endOffset);
    insertLeaveRequest.run(
      randomUUID(),
      employeeIds[employeeIndex - 1] ?? "",
      type,
      startDate,
      endDate,
      countWeekdays(startDate, endDate),
      reason ?? null,
      status,
      status === "pending" ? null : now,
      status === "rejected" ? (reason ?? null) : null,
      now,
    );
  }
  console.log(
    `Seeded database: ${DEPARTMENTS.length} departments, ${employeeIds.length} employees, ${LEAVE_REQUESTS.length} leave requests`,
  );
}
