import type { EmployeeResponse } from '../../../shared/contracts/employee.contract';

import { Badge } from '../../shared/ui/badge';
import { Card, CardBody, CardTitle } from '../../shared/ui/card';
import { Avatar } from '../../shared/ui/avatar';
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONES } from './labels';

export function EmployeeProfileHeader({ employee }: { employee: EmployeeResponse }) {
  const name = `${employee.firstName} ${employee.lastName}`;
  return (
    <Card>
      <CardBody className="flex items-center gap-5 p-6 pb-5">
        <Avatar className="h-16 w-16 shrink-0 text-2xl" name={name} size="lg" />
        <div className="min-w-0 flex-1">
          <CardTitle className="text-xl">{name}</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">{employee.jobTitle}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={EMPLOYMENT_STATUS_TONES[employee.status] ?? 'neutral'}>
              {EMPLOYMENT_STATUS_LABELS[employee.status] ?? employee.status}
            </Badge>
            {employee.departmentName !== null && employee.departmentName !== undefined && (
              <span className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                {employee.departmentName}
              </span>
            )}
            {employee.managerName !== null && employee.managerName !== undefined && (
              <span className="text-xs text-muted-foreground">
                Reports to {employee.managerName}
              </span>
            )}
          </div>
        </div>
      </CardBody>
    </Card>
  );
}
