import { useNavigate, useSearch } from '@tanstack/react-router';

import type { ListLeaveRequestsQuery } from '../../../shared/contracts/leave-request.contract';

import { Select } from '../../shared/ui/select';

import { LEAVE_STATUS_LABELS, LEAVE_TYPE_LABELS, type LeaveStatus, type LeaveType } from './labels';

const SEGMENT_ITEMS: ReadonlyArray<{ key: LeaveStatus; label: string }> = [
  { key: 'pending', label: LEAVE_STATUS_LABELS.pending },
  { key: 'approved', label: LEAVE_STATUS_LABELS.approved },
  { key: 'rejected', label: LEAVE_STATUS_LABELS.rejected },
  { key: 'cancelled', label: LEAVE_STATUS_LABELS.cancelled },
];

export function LeaveToolbar() {
  const search = useSearch({ from: '/leave' });
  const navigate = useNavigate({ from: '/leave' });

  const pickStatus = (status: ListLeaveRequestsQuery['status']) => {
    void navigate({
      replace: true,
      search: { ...search, status, page: 1 },
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <nav aria-label="Filter by leave status" className="inline-flex rounded-md border border-border bg-surface p-1">
        <button
          type="button"
          aria-pressed={search.status === undefined}
          className={[
            'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            search.status === undefined
              ? 'bg-primary text-white'
              : 'text-muted-foreground hover:text-foreground',
          ].join(' ')}
          onClick={() => { pickStatus(undefined); }}
        >
          All
        </button>
        {SEGMENT_ITEMS.map((item) => (
          <button
            key={item.key}
            type="button"
            aria-pressed={search.status === item.key}
            className={[
              'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
              search.status === item.key
                ? 'bg-primary text-white'
                : 'text-muted-foreground hover:text-foreground',
            ].join(' ')}
            onClick={() => { pickStatus(item.key); }}
          >
            {item.label}
          </button>
        ))}
      </nav>
      <div className="w-44 sm:w-52">
        <Select
          aria-label="Filter by leave type"
          onChange={(event) => {
            void navigate({
              replace: true,
              search: {
                ...search,
                type: event.target.value === '' ? undefined : (event.target.value as LeaveType),
                page: 1,
              },
            });
          }}
          value={search.type ?? ''}
        >
          <option value="">All types</option>
          {(Object.keys(LEAVE_TYPE_LABELS) as LeaveType[]).map((type) => (
            <option key={type} value={type}>
              {LEAVE_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
      </div>
    </div>
  );
}
