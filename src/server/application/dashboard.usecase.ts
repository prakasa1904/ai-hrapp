import { addDaysIso, todayIso } from "../domain/dates.js";
import type {
  DepartmentHeadcount,
  DepartmentRepository,
  EmployeeRepository,
  LeaveRequestRepository,
  LeaveRequestWithEmployeeName,
} from "./repositories.js";

export interface EmployeesOnLeaveToday {
  employeeId: string;
  employeeName: string;
  type: "annual" | "sick" | "unpaid" | "parental";
  startDate: string;
  endDate: string;
  days: number;
}

export interface UpcomingApprovedLeave extends EmployeesOnLeaveToday {
  id: string;
}

export interface DashboardSummary {
  headcountByStatus: {
    active: number;
    onLeave: number;
    terminated: number;
  };
  headcountByDepartment: DepartmentHeadcount[];
  employeesOnLeaveToday: EmployeesOnLeaveToday[];
  pendingLeaveRequests: number;
  newHiresLast30Days: number;
  upcomingApprovedLeaves: UpcomingApprovedLeave[];
}

export interface DashboardUseCase {
  getSummary(today?: string): Promise<DashboardSummary>;
}

export function createDashboardUseCase(
  departments: DepartmentRepository,
  employees: EmployeeRepository,
  leaveRequests: LeaveRequestRepository,
): DashboardUseCase {
  return {
    async getSummary(today = todayIso()) {
      const [headcountByStatus, headcountByDepartment, coveringToday, pendingCount, newHires, upcoming] =
        await Promise.all([
          employees.headcountByStatus(),
          departments.headcountByDepartment(),
          leaveRequests.findCoveringDate(today),
          leaveRequests.countPending(),
          employees.countHiredSince(addDaysIso(today, -30)),
          leaveRequests.findUpcomingApproved(today, 5),
        ]);
      return {
        headcountByStatus: {
          active: headcountByStatus.active,
          onLeave: headcountByStatus.on_leave,
          terminated: headcountByStatus.terminated,
        },
        headcountByDepartment,
        employeesOnLeaveToday: coveringToday.map(toLeaveSummary),
        pendingLeaveRequests: pendingCount,
        newHiresLast30Days: newHires,
        upcomingApprovedLeaves: upcoming.map((item) => ({ id: item.id, ...toLeaveSummary(item) })),
      };
    },
  };
}

function toLeaveSummary(item: LeaveRequestWithEmployeeName): EmployeesOnLeaveToday {
  return {
    employeeId: item.employeeId,
    employeeName: item.employeeName,
    type: item.type,
    startDate: item.startDate,
    endDate: item.endDate,
    days: item.days,
  };
}
