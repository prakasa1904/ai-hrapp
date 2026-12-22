import type { DataTableColumns } from '../../shared/ui/data-table';
import type { LeaveRequestResponse } from '../../../shared/contracts/leave-request.contract';

import { Badge } from '../../shared/ui/badge';
import { formatDate, formatDateRange } from '../../shared/lib/format';

import { LEAVE_STATUS_LABELS, LEAVE_STATUS_TONES, LEAVE_TYPE_LABELS, LEAVE_TYPE_TONES } from './labels';
import { LeaveReviewActions } from './review-actions';

export function leaveColumns(): DataTableColumns<LeaveRequestResponse> {
  return [
    {
      id: 'employee',
      accessorFn: (row) => row.employeeName,
      header: 'Employee',
      cell: ({ getValue }) => (
        <span className="block text-sm font-medium text-foreground">{String(getValue())}</span>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => {
        const value = row.original.type;
        return (
          <Badge tone={LEAVE_TYPE_TONES[value] ?? 'neutral'}>
            {LEAVE_TYPE_LABELS[value] ?? String(value)}
          </Badge>
        );
      },
    },
    {
      id: 'dates',
      accessorFn: (row) => formatDateRange(row.startDate, row.endDate),
      header: 'Dates',
    },
    {
      accessorKey: 'days',
      header: 'Days',
      cell: ({ getValue }) => (
        <span className="tabular-nums text-slate-600">{String(getValue())}</span>
      ),
    },
    {
      accessorKey: 'reason',
      header: 'Reason',
      cell: ({ row }) => {
        const value = row.original.reason;
        return (
          <span className="block max-w-[16rem] truncate text-slate-600">
            {value === null || value === undefined || value === '' ? '—' : String(value)}
          </span>
        );
      },
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const value = row.original.status;
        return (
          <Badge tone={LEAVE_STATUS_TONES[value] ?? 'neutral'}>
            {LEAVE_STATUS_LABELS[value] ?? String(value)}
          </Badge>
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: 'Requested at',
      cell: ({ row }) => <span className="text-slate-600">{formatDate(row.original.createdAt)}</span>,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const request = row.original;
        if (request.status !== 'pending') {
          return null;
        }
        return <LeaveReviewActions leaveRequest={request} />;
      },
    },
  ];
}
