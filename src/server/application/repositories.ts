import type { Department } from "../domain/department.js";
import type { EmploymentStatus, EmploymentType, Employee } from "../domain/employee.js";
import type { LeaveRequest, LeaveStatus, LeaveType } from "../domain/leave-request.js";

export interface DepartmentWithEmployeeCount extends Department {
  employeeCount: number;
}

export interface DepartmentHeadcount {
  departmentId: string;
  departmentName: string;
  employeeCount: number;
}

export interface DepartmentRepository {
  findPage(params: { search: string | undefined; limit: number; offset: number }): Promise<{
    rows: DepartmentWithEmployeeCount[];
    total: number;
  }>;
  findById(id: string): Promise<Department | null>;
  findByIdWithEmployeeCount(id: string): Promise<DepartmentWithEmployeeCount | null>;
  existsByName(name: string): Promise<boolean>;
  insert(department: Department): Promise<void>;
  update(id: string, patch: { name?: string; description: string | null }): Promise<Department | null>;
  deleteById(id: string): Promise<boolean>;
  headcountByDepartment(): Promise<DepartmentHeadcount[]>;
}

export interface EmployeeWithRelations extends Employee {
  departmentName: string | null;
  managerName: string | null;
}

export interface EmployeeListFilters {
  search?: string;
  departmentId?: string;
  status?: EmploymentStatus;
  employmentType?: EmploymentType;
  sort: "name" | "hireDate" | "jobTitle";
  order: "asc" | "desc";
}

export interface EmployeePatch {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string | null;
  jobTitle?: string;
  departmentId?: string;
  managerId?: string | null;
  employmentType?: EmploymentType;
  status?: EmploymentStatus;
  hireDate?: string;
  salary?: number;
}

export interface EmployeeRepository {
  findPage(filters: EmployeeListFilters, limit: number, offset: number): Promise<{ rows: Employee[]; total: number }>;
  findById(id: string): Promise<Employee | null>;
  findByIdWithRelations(id: string): Promise<EmployeeWithRelations | null>;
  existsByEmail(email: string, excludeId?: string): Promise<boolean>;
  nextEmployeeCode(): Promise<string>;
  insert(employee: Employee): Promise<void>;
  updateById(id: string, patch: EmployeePatch): Promise<Employee | null>;
  countByDepartment(departmentId: string): Promise<number>;
  headcountByStatus(): Promise<Record<EmploymentStatus, number>>;
  countHiredSince(dateIso: string): Promise<number>;
}

export interface LeaveRequestWithEmployeeName extends LeaveRequest {
  employeeName: string;
}

export interface LeaveRequestFilter {
  status?: LeaveStatus;
  employeeId?: string;
  type?: LeaveType;
}

export interface LeaveRequestRepository {
  findPage(filter: LeaveRequestFilter, limit: number, offset: number): Promise<{
    rows: LeaveRequestWithEmployeeName[];
    total: number;
  }>;
  findById(id: string): Promise<LeaveRequest | null>;
  findByIdWithRelations(id: string): Promise<LeaveRequestWithEmployeeName | null>;
  findOverlappingActive(
    employeeId: string,
    startDate: string,
    endDate: string,
  ): Promise<LeaveRequestWithEmployeeName[]>;
  countPending(): Promise<number>;
  findCoveringDate(dateIso: string): Promise<LeaveRequestWithEmployeeName[]>;
  findUpcomingApproved(fromDateIso: string, limit: number): Promise<LeaveRequestWithEmployeeName[]>;
  insert(leaveRequest: LeaveRequest): Promise<void>;
  updateById(id: string, patch: { status: LeaveStatus; reviewedAt: string; reviewNote: string | null }): Promise<LeaveRequest | null>;
}
