import type { SortingState } from '@tanstack/react-table';
import { Link } from '@tanstack/react-router';

import type { ListEmployeesQuery } from '../../../shared/contracts/employee.contract';
import type { DepartmentResponse } from '../../../shared/contracts/department.contract';

import { Avatar } from '../../shared/ui/avatar';
import { Badge } from '../../shared/ui/badge';
import { formatDate } from '../../shared/lib/format';
import type { DataTableColumns } from '../../shared/ui/data-table';

import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONES, EMPLOYMENT_TYPE_LABELS, type EmployeeStatus, type EmployeeType } from './labels';
import type { EmployeeListItem } from './api';

export const EMPLOYEE_SORT_COLUMNS = {
  employee: 'name',
  hireDate: 'hireDate',
  jobTitle: 'jobTitle',
} as const;

export function columnIdForSort(sort: ListEmployeesQuery['sort']): string | undefined {
  return (Object.entries(EMPLOYEE_SORT_COLUMNS) as Array<[string, string]>).find(
    (entry) => entry[1] === sort,
  )?.[0];
}

export function employeeColumns({
  departments,
}: {
  departments: readonly DepartmentResponse[];
}): DataTableColumns<EmployeeListItem> {
  const departmentNames = new Map<string, string>();
  for (const department of departments) {
    departmentNames.set(department.id, department.name);
  }

  const typeLabel = (value: EmployeeType): string => {
    const label = EMPLOYMENT_TYPE_LABELS[value];
    return label === undefined ? String(value) : label;
  };

  const statusBadge = (value: EmployeeStatus) => (
    <Badge tone={EMPLOYMENT_STATUS_TONES[value] ?? 'neutral'}>
      {EMPLOYMENT_STATUS_LABELS[value] ?? value}
    </Badge>
  );

  return [
    {
      id: 'employee',
      accessorFn: (row) => `${row.firstName} ${row.lastName}`,
      header: 'Employee',
      meta: { sortKey: EMPLOYEE_SORT_COLUMNS.employee },
      cell: ({ row }) => {
        const item = row.original;
        const name = `${item.firstName} ${item.lastName}`;
        return (
          <Link
            className="block min-w-0"
            onClick={(event) => {
              event.stopPropagation();
            }}
            params={{ employeeId: item.id }}
            to="/employees/$employeeId"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="shrink-0" name={name} size="sm" />
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium text-foreground">{name}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.email}</span>
              </span>
            </div>
          </Link>
        );
      },
    },
    {
      accessorKey: 'employeeCode',
      header: 'Code',
      cell: ({ row }) => (
        <span className="tabular-nums text-slate-600">{row.original.employeeCode}</span>
      ),
    },
    {
      accessorKey: 'jobTitle',
      header: 'Job title',
      meta: { sortKey: EMPLOYEE_SORT_COLUMNS.jobTitle },
      cell: ({ row }) => <span className="text-slate-600">{row.original.jobTitle}</span>,
    },
    {
      id: 'department',
      accessorFn: (row) => departmentNames.get(row.departmentId) ?? row.departmentId,
      header: 'Department',
    },
    {
      accessorKey: 'employmentType',
      header: 'Type',
      cell: ({ row }) => <span className="text-slate-600">{typeLabel(row.original.employmentType)}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => statusBadge(row.original.status),
    },
    {
      accessorKey: 'hireDate',
      header: 'Hire date',
      meta: { sortKey: EMPLOYEE_SORT_COLUMNS.hireDate },
      cell: ({ row }) => <span className="text-slate-600">{formatDate(row.original.hireDate)}</span>,
    },
  ];
}

export function sortFromSortingState(sorting: SortingState): Pick<ListEmployeesQuery, 'sort' | 'order'> | undefined {
  const sorted = sorting[0];
  if (sorted === undefined) {
    return undefined;
  }
  const sortKey = sorted.id as keyof typeof EMPLOYEE_SORT_COLUMNS;
  const sort = EMPLOYEE_SORT_COLUMNS[sortKey];
  if (sort === undefined) {
    return undefined;
  }
  return { sort, order: sorted.desc ? 'desc' : 'asc' };
}
