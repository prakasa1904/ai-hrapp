import { ValidationError } from "./errors.js";

export const EMPLOYMENT_TYPES = ["full_time", "part_time", "contract", "intern"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const EMPLOYMENT_STATUSES = ["active", "on_leave", "terminated"] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

export const EMPLOYEE_NAME_MIN_LENGTH = 1;
export const EMPLOYEE_NAME_MAX_LENGTH = 50;
export const EMPLOYEE_JOB_TITLE_MAX_LENGTH = 100;
export const EMPLOYEE_PHONE_MAX_LENGTH = 30;

export interface Employee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  departmentId: string;
  managerId: string | null;
  employmentType: EmploymentType;
  status: EmploymentStatus;
  hireDate: string;
  salary: number;
  createdAt: string;
  updatedAt: string;
}

export interface NewEmployeeFields {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  jobTitle: string;
  departmentId: string;
  managerId: string | null;
  employmentType: EmploymentType;
  hireDate: string;
  salary: number;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(normalized)) {
    throw new ValidationError("Email must be a valid email address");
  }
  return normalized;
}

export function validateEmployeeName(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed.length < EMPLOYEE_NAME_MIN_LENGTH || trimmed.length > EMPLOYEE_NAME_MAX_LENGTH) {
    throw new ValidationError(`${label} must be between 1 and ${EMPLOYEE_NAME_MAX_LENGTH} characters`);
  }
  return trimmed;
}

export function validateJobTitle(jobTitle: string): string {
  const trimmed = jobTitle.trim();
  if (trimmed.length < EMPLOYEE_NAME_MIN_LENGTH || trimmed.length > EMPLOYEE_JOB_TITLE_MAX_LENGTH) {
    throw new ValidationError(`Job title must be between 1 and ${EMPLOYEE_JOB_TITLE_MAX_LENGTH} characters`);
  }
  return trimmed;
}

export function validateSalary(salary: number): number {
  if (!Number.isInteger(salary) || salary < 0 || salary > 1_000_000_000_000) {
    throw new ValidationError("Salary must be a non-negative integer (monthly IDR)");
  }
  return salary;
}

export function assertNotOwnManager(employeeId: string, managerId: string | null): void {
  if (managerId !== null && managerId === employeeId) {
    throw new ValidationError("An employee cannot be their own manager");
  }
}

export function employeeDisplayName(employee: { firstName: string; lastName: string }): string {
  return `${employee.firstName} ${employee.lastName}`;
}
