import { type DepartmentHeadcount } from '../../../shared/contracts/dashboard.contract';
import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';

export function HeadcountByDepartment({ departments }: { departments: readonly DepartmentHeadcount[] }) {
  const maxCount = departments.reduce((max, item) => Math.max(max, item.employeeCount), 0);

  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Headcount by department</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <div className="space-y-3">
          {departments.map((item) => {
            const percentage =
              maxCount === 0 || item.employeeCount === 0
                ? 0
                : Math.ceil((item.employeeCount / maxCount) * 100);
            return (
              <div className="flex items-center gap-3 min-w-0" key={item.departmentId}>
                <span className="shrink-0 text-xs font-medium text-muted-foreground w-28">{item.departmentName}</span>
                <div className="h-2 flex-1 rounded-full bg-slate-100">
                  <div
                    aria-hidden="true"
                    className={`h-2 rounded-full bg-indigo-500 w-[${percentage}%]`}
                  />
                </div>
                <span className="shrink-0 tabular-nums text-right text-xs font-semibold text-foreground w-8">
                  {item.employeeCount}
                </span>
              </div>
            );
          })}
          {departments.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">No departments found.</p>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
