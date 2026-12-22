import { type LeaveSummary } from '../../../shared/contracts/dashboard.contract';
import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import { LeaveRow, LeaveRowSkeleton } from './leave-row';

export function UpcomingLeave({ leaves }: { leaves: readonly LeaveSummary[] }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Upcoming leave</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        {leaves.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">No upcoming leave requests.</p>
        )}
        <div className="space-y-2.5">
          {leaves.map((item) => (
            <LeaveRow item={item} key={item.id} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

export function UpcomingLeaveSkeleton() {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Upcoming leave</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <LeaveRowSkeleton key={`upcoming-${index}`} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
