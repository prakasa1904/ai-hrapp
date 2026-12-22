import type { ChangeEvent } from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';

import { Button } from './button';
import { Select } from './select';

export type PageWindow = readonly (number | 'ellipsis')[];

function getPageWindow(current: number, total: number): PageWindow {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const window: (number | 'ellipsis')[] = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) {
    window.push('ellipsis');
  }
  for (let page = start; page <= end; page += 1) {
    window.push(page);
  }
  if (end < total - 1) {
    window.push('ellipsis');
  }
  window.push(total);
  return window;
}

function formatSpan(page: number, pageSize: number, totalItems: number): string {
  if (totalItems === 0) {
    return 'No results';
  }
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);
  return `Showing ${from}–${to} of ${totalItems} results`;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  pageSizeOptions?: readonly number[];
  pageSizeLabel?: string;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  pageSizeOptions,
  onPageChange,
  onPageSizeChange,
  pageSizeLabel = 'Per page',
}: PaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const showControls = onPageChange !== undefined;

  if (!showControls && onPageSizeChange === undefined) {
    return <span className="text-xs text-muted-foreground">{formatSpan(page, pageSize, totalItems)}</span>;
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <p className="min-w-36 shrink-0 text-xs text-muted-foreground">
        {formatSpan(page, pageSize, totalItems)}
      </p>
      {onPageSizeChange !== undefined && pageSizeOptions !== undefined && (
        <label className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
          <span>{pageSizeLabel}</span>
          <Select
            aria-label={pageSizeLabel}
            className="h-7 w-22 px-1 text-xs"
            onChange={(event: ChangeEvent<HTMLSelectElement>) => { onPageSizeChange(Number(event.target.value)); }}
            value={pageSize}
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </Select>
        </label>
      )}
      <div className="flex items-center gap-1">
        <Button
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => { onPageChange(Math.max(1, page - 1)); }}
          size="sm"
          variant="ghost"
        >
          <ChevronLeft aria-hidden="true" size={16} strokeWidth={1.75} />
        </Button>
        {getPageWindow(page, pageCount).map((windowPage, index) => {
          if (windowPage === 'ellipsis') {
            return (
              <span aria-hidden="true" className="px-1 text-xs text-muted-foreground" key={`ellipsis-${index}`}>
                …
              </span>
            );
          }
          return (
            <Button
              aria-current={windowPage === page ? 'page' : undefined}
              key={windowPage}
              onClick={() => { onPageChange(windowPage); }}
              size="sm"
              variant={windowPage === page ? 'primary' : 'ghost'}
            >
              {windowPage}
            </Button>
          );
        })}
        <Button
          aria-label="Next page"
          disabled={page >= pageCount}
          onClick={() => { onPageChange(Math.min(pageCount, page + 1)); }}
          size="sm"
          variant="ghost"
        >
          <ChevronRight aria-hidden="true" size={16} strokeWidth={1.75} />
        </Button>
      </div>
    </div>
  );
}
