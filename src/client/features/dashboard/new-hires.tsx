import { UserPlus } from 'lucide-react';

import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import { Skeleton } from '../../shared/ui/skeleton';

export function NewHires({ count }: { count: number }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>New hires (30 days)</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <div className="flex items-center gap-3">
          <UserPlus aria-hidden="true" className="h-10 w-10 shrink-0 rounded-lg bg-indigo-50 text-indigo-600" />
          <div className="space-y-0.5 text-right sm:text-left">
            <p className="text-3xl font-bold tabular-nums tracking-tight text-foreground">{count}</p>
            <p className="text-xs text-muted-foreground">
              team members joined in the last 30 days
            </p>
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export function NewHiresSkeleton() {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>New hires (30 days)</CardTitle>
      </CardHeader>
      <CardBody className="items-center gap-3 p-5 pt-3 sm:flex-row">
        <div aria-hidden="true" className="h-10 w-10 shrink-0 rounded-lg bg-muted" />
        <div className="space-y-2">
          <Skeleton className="h-7 w-16" />
          <Skeleton className="h-3.5 w-40" />
        </div>
      </CardBody>
    </Card>
  );
}
