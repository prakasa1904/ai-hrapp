import { ErrorState } from '../../shared/ui/error-state';
import { PageHeader } from '../../shared/ui/page-header';
import { HeadcountByDepartment } from './headcount-by-department';
import { HeadcountByDepartmentSkeleton } from './headcount-by-department-skeleton';
import { NewHires, NewHiresSkeleton } from './new-hires';
import { OnLeaveToday, OnLeaveTodaySkeleton } from './on-leave-today';
import { DashboardStatCards, DashboardStatCardsSkeleton } from './dashboard-stat-cards';
import { UpcomingLeave, UpcomingLeaveSkeleton } from './upcoming-leave';
import { useDashboard } from './hooks';

function DashboardDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <HeadcountByDepartmentSkeleton />
      </div>
      <div>
        <OnLeaveTodaySkeleton />
      </div>
      <UpcomingLeaveSkeleton />
      <NewHiresSkeleton />
    </div>
  );
}

export function DashboardPage() {
  const { data, error, isError, isLoading, refetch } = useDashboard();
  const showError = isError && data === undefined;

  if (isLoading) {
    return (
      <>
        <PageHeader description="Workforce overview at a glance" title="Dashboard" />
        <DashboardStatCardsSkeleton />
        <DashboardDetailSkeleton />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader description="Workforce overview at a glance" title="Dashboard" />
      {showError && (
        <ErrorState
          message={error === null || error === undefined ? 'Unknown error' : error.message}
          onRetry={() => {
            void refetch();
          }}
        />
      )}
      {!showError && data !== undefined && (
        <>
          <DashboardStatCards data={data} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <HeadcountByDepartment departments={data.headcountByDepartment} />
            </div>
            <div>
              <OnLeaveToday employees={data.employeesOnLeaveToday} />
            </div>
            <UpcomingLeave leaves={data.upcomingApprovedLeaves} />
            <NewHires count={data.newHiresLast30Days} />
          </div>
        </>
      )}
    </div>
  );
}
