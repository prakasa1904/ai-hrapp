import { CalendarClock, Hourglass, UserCheck, Users } from 'lucide-react';

import { type DashboardResponse } from '../../../shared/contracts/dashboard.contract';
import { StatCard } from '../../shared/ui/stat-card';
import { Skeleton } from '../../shared/ui/skeleton';

export function DashboardStatCards({ data }: { data: DashboardResponse }) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        description="Active + on leave + terminated"
        icon={Users}
        label="Total employees"
        value={data.headcountByStatus.active + data.headcountByStatus.onLeave + data.headcountByStatus.terminated}
      />
      <StatCard
        icon={UserCheck}
        label="Active"
        value={data.headcountByStatus.active}
        description="Currently active staff"
      />
      <StatCard
        icon={CalendarClock}
        label="On leave today"
        value={data.employeesOnLeaveToday.length}
        description="Out of office right now"
      />
      <StatCard
        icon={Hourglass}
        label="Pending leave requests"
        value={data.pendingLeaveRequests}
        description="Awaiting approval"
      />
    </div>
  );
}

export function DashboardStatCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          aria-hidden="true"
          className="flex items-center gap-3 rounded-xl border border-border bg-white p-5 shadow-card"
          key={`stat-${index}`}
        >
          <div className="h-10 w-[106px] space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-16" />
          </div>
          <div className="h-10 w-10 shrink-0 rounded-lg bg-muted" />
        </div>
      ))}
    </div>
  );
}

