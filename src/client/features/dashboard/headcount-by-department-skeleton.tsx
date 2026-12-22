import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import { Skeleton } from '../../shared/ui/skeleton';

export function HeadcountByDepartmentSkeleton() {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Headcount by department</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <div className="space-y-3" aria-hidden="true">
          {Array.from({ length: 5 }).map((_, index) => (
            <div className="flex items-center gap-3 min-w-0" key={`bar-${index}`}>
              <Skeleton className="h-4 w-28" />
              <div className="flex h-4 w-full items-center gap-2">
                <Skeleton className="h-4 w-2/3 rounded-full" />
                <Skeleton className="h-4 w-8" />
              </div>
            </div>
          ))}
        </div>
      </CardBody>
    </Card>
  );
}
