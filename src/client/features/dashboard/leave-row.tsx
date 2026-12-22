import { type LeaveSummary } from '../../../shared/contracts/dashboard.contract';
import { formatDateRange } from '../../shared/lib/format';
import { Badge, type BadgeTone } from '../../shared/ui/badge';
import { Avatar } from '../../shared/ui/avatar';

export type LeaveRowItem = Pick<LeaveSummary, 'employeeId' | 'employeeName' | 'type' | 'startDate' | 'endDate' | 'days'>;

const LEAVE_TYPE_TONE: Record<LeaveRowItem['type'], BadgeTone> = {
  annual: 'emerald',
  sick: 'rose',
  unpaid: 'amber',
  parental: 'indigo',
};

export function LeaveRow({ item }: { item: LeaveRowItem }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
      <Avatar className="shrink-0" name={item.employeeName} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{item.employeeName}</p>
        <p className="text-xs text-muted-foreground">{formatDateRange(item.startDate, item.endDate)}</p>
      </div>
      <div className="shrink-0 text-right text-xs text-muted-foreground">
        <p>{item.days} day{item.days === 1 ? '' : 's'}</p>
      </div>
      <Badge tone={LEAVE_TYPE_TONE[item.type]}>{item.type}</Badge>
    </div>
  );
}

export function LeaveRowSkeleton() {
  return (
    <div aria-hidden="true" className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
      <div className="h-8 w-8 shrink-0 rounded-full bg-muted" />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="h-3.5 w-32 rounded bg-muted" />
        <div className="h-3 w-24 rounded bg-muted" />
      </div>
      <div className="shrink-0 h-3.5 w-12 rounded bg-muted" />
      <div className="shrink-0 h-7 w-16 rounded-full bg-muted" />
    </div>
  );
}
