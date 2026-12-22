import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import {
  formatCurrencyIDR,
  formatDate,
} from '../../shared/lib/format';
import type { EmployeeResponse } from '../../../shared/contracts/employee.contract';
import { EMPLOYMENT_TYPE_LABELS } from './labels';

interface DefinitionItem {
  label: string;
  value: string | null;
}

function DefinitionList({ items }: { items: readonly DefinitionItem[] }) {
  return (
    <dl className="divide-y divide-border">
      {items.map((item) => (
        <div className="flex justify-between gap-4 py-2.5 text-sm" key={item.label}>
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="font-medium tabular-nums text-foreground">
            {item.value === null ? '—' : item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function EmployeeContactCard({ employee }: { employee: EmployeeResponse }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Contact</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <DefinitionList
          items={[
            { label: 'Email', value: employee.email },
            { label: 'Phone', value: employee.phone },
          ]}
        />
      </CardBody>
    </Card>
  );
}

export function EmployeeEmploymentCard({ employee }: { employee: EmployeeResponse }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Employment</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <DefinitionList
          items={[
            { label: 'Employee code', value: employee.employeeCode },
            { label: 'Job title', value: employee.jobTitle },
            {
              label: 'Employment type',
              value: EMPLOYMENT_TYPE_LABELS[employee.employmentType] ?? employee.employmentType,
            },
            { label: 'Hire date', value: formatDate(employee.hireDate) },
          ]}
        />
      </CardBody>
    </Card>
  );
}

export function EmployeeCompensationCard({ employee }: { employee: EmployeeResponse }) {
  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <CardTitle>Compensation</CardTitle>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        <DefinitionList
          items={[
            { label: 'Monthly salary', value: formatCurrencyIDR(employee.salary) },
            { label: 'Currency', value: 'IDR' },
            { label: 'Department', value: employee.departmentName },
            { label: 'Manager', value: employee.managerName },
          ]}
        />
      </CardBody>
    </Card>
  );
}
