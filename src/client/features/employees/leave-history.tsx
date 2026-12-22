import type { BadgeTone } from '../../shared/ui/badge';
import { Badge } from '../../shared/ui/badge';
import { Card, CardBody, CardHeader, CardTitle } from '../../shared/ui/card';
import { DataTable, type DataTableColumns } from '../../shared/ui/data-table';
import { ErrorState } from '../../shared/ui/error-state';
import { formatDateRange } from '../../shared/lib/format';

import { useLeaveHistory } from './hooks';
import type { LeaveHistoryItem } from './api';

const LEAVE_TYPE_TONES: Record<LeaveHistoryItem['type'], BadgeTone> = {
  annual: 'emerald',
  sick: 'rose',
  unpaid: 'amber',
  parental: 'indigo',
};

const LEAVE_STATUS_TONES: Record<LeaveHistoryItem['status'], BadgeTone> = {
  pending: 'amber',
  approved: 'emerald',
  rejected: 'rose',
  cancelled: 'neutral',
};

const columns: DataTableColumns<LeaveHistoryItem> = [
  {
    accessorKey: 'type',
    header: 'Type',
    cell: ({ row }) => (
      <Badge tone={LEAVE_TYPE_TONES[row.original.type]}>{String(row.original.type)}</Badge>
    ),
  },
  {
    id: 'dates',
    accessorFn: (row) => formatDateRange(row.startDate, row.endDate),
    header: 'Dates',
  },
  {
    accessorKey: 'days',
    header: 'Days',
    cell: ({ getValue }) => <span className="tabular-nums text-slate-600">{String(getValue())}</span>,
  },
  {
    accessorKey: 'reason',
    header: 'Reason',
    cell: ({ getValue }) => (
      <span className="block max-w-[14rem] truncate text-slate-600">
        {getValue() === null || getValue() === undefined ? '—' : String(getValue())}
      </span>
    ),
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => (
      <Badge tone={LEAVE_STATUS_TONES[row.original.status]}>{String(row.original.status)}</Badge>
    ),
  },
];

export function LeaveHistory({ employeeId, employeeName }: { employeeId: string; employeeName: string }) {
  const history = useLeaveHistory(employeeId);

  return (
    <Card>
      <CardHeader className="p-5 pb-2">
        <div className="flex items-baseline justify-between gap-3">
          <CardTitle>Leave history</CardTitle>
          <span className="text-xs text-muted-foreground">
            {history.data === undefined ? '…' : `${history.data.length} request${history.data.length === 1 ? '' : 's'}`}
          </span>
        </div>
      </CardHeader>
      <CardBody className="p-5 pt-3">
        {history.error !== null && history.error !== undefined && history.data === undefined ? (
          <ErrorState
            message={history.error.message}
            onRetry={() => {
              void history.refetch();
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              columns={columns}
              data={history.data ?? []}
              enableSorting={false}
              emptyLabel={`${employeeName} has no leave requests yet.`}
            loading={history.isLoading}
            onPageChange={() => undefined}
            sorting={[]}
            onSortingChange={() => undefined}
            page={1}
            pageSize={100}
              total={history.data?.length ?? 0}
            />
          </div>
        )}
      </CardBody>
    </Card>
  );
}
