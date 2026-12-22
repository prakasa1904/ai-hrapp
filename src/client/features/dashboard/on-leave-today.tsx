import { XCircle } from 'lucide-react';

import { type LeaveRowItem } from './leave-row';
import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import { LeaveRow, LeaveRowSkeleton } from './leave-row';

export function OnLeaveToday({ employees }: { employees: readonly LeaveRowItem[] }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>On leave today</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        {employees.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            <XCircle className="mx-auto mb-2 h-6 w-6 text-muted-foreground" aria-hidden="true" />
            Nobody is on leave today.
          </p>
        )}
        <div className="space-y-2.5">
          {employees.map((item) => (
            <LeaveRow item={item} key={item.employeeId} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}

export function OnLeaveTodaySkeleton() {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>On leave today</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <LeaveRowSkeleton key={`on-leave-${index}`} />
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
