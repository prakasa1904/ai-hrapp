import {
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
} from '@tanstack/react-table';

import { ChevronsUpDown, ChevronDown, ChevronUp } from 'lucide-react';

import { EmptyState } from './empty-state';
import { Pagination } from './pagination';
import { Skeleton } from './skeleton';

export type DataTableColumns<TData extends RowData> = Array<ColumnDef<typeof features, TData>>;

const SKELETON_ROW_COUNT = 6;

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
});

export interface DataTableProps<TData extends RowData> {
  columns: Array<ColumnDef<typeof features, TData>>;
  data: readonly TData[];
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  loading?: boolean;
  emptyLabel?: string;
  enableSorting?: boolean;
  onRowClick?: (row: TData) => void;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  sorting,
  onSortingChange,
  total,
  page,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  loading = false,
  emptyLabel = 'No records found.',
  enableSorting = true,
  onRowClick,
}: DataTableProps<TData>) {
  const table = useTable<typeof features, TData>({
    features,
    columns,
    data: loading ? [] : data,
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
    rowCount: total,
    onPaginationChange: () => undefined,
    onSortingChange: (updater) => {
      onSortingChange(typeof updater === 'function' ? updater(sorting) : updater);
    },
    state: {
      pagination: { pageIndex: page - 1, pageSize },
      sorting,
    },
  });

  const headerGroups = table.getHeaderGroups();
  const rows = table.getRowModel().rows;
  const allColumns = table.getAllColumns();
  const columnCount = allColumns.length === 0 ? 1 : allColumns.length;
  const isEmpty = !loading && rows.length === 0;

  return (
    <div className="w-full">
      <table className="w-full">
        <thead>
          {headerGroups.map((group) => (
            <tr key={group.id} className="border-b border-border">
              {group.headers.map((header) => {
                const sortState = header.column.getIsSorted();
                const sorted = sortState !== false;
                const label =
                  typeof header.column.columnDef.header === 'string'
                    ? header.column.columnDef.header
                    : header.id;

                return (
                  <th
                    aria-sort={sorted ? (sortState === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className="px-4 py-3 text-left align-middle"
                    key={header.id}
                    scope="col"
                  >
                    {header.isPlaceholder === false &&
                      (enableSorting ? (
                        <button
                          aria-label={`Sort by ${label}`}
                          className="inline-flex w-full items-center gap-1 text-left text-sm font-semibold text-muted-foreground hover:text-foreground"
                          onClick={header.column.getToggleSortingHandler()}
                          type="button"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {sorted && sortState === 'asc' ? (
                            <ChevronUp aria-hidden="true" className="shrink-0 text-muted-foreground" size={14} strokeWidth={2} />
                          ) : sorted ? (
                            <ChevronDown aria-hidden="true" className="shrink-0 text-muted-foreground" size={14} strokeWidth={2} />
                          ) : (
                            <ChevronsUpDown aria-hidden="true" className="shrink-0 text-muted-foreground/40" size={14} strokeWidth={1.75} />
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex w-full items-center text-left text-sm font-semibold text-muted-foreground">
                          {flexRender(header.column.columnDef.header, header.getContext())}
                        </span>
                      ))}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody className="divide-y divide-border">
          {loading &&
            Array.from({ length: SKELETON_ROW_COUNT }, (_, rowIndex) => (
              <tr className="py-3" key={`skeleton-${rowIndex}`}>
                <td colSpan={columnCount}>
                  <Skeleton className="h-4 w-full" />
                </td>
              </tr>
            ))}
          {isEmpty && (
            <tr>
              <td colSpan={columnCount}>
                <EmptyState description={emptyLabel} title="No records" />
              </td>
            </tr>
          )}
          {!loading &&
            rows.map((row) => (
              <tr
                key={row.id}
                {...(onRowClick === undefined
                  ? undefined
                  : {
                      className: 'cursor-pointer hover:bg-muted',
                      onClick: () => {
                        onRowClick(row.original);
                      },
                    })}
              >
                {row.getAllCells().map((cell) => (
                  <td className="px-4 py-3 text-sm text-slate-600" key={cell.id}>
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 sm:items-center">
        <span className="whitespace-nowrap text-xs text-muted-foreground">
          {total} {total === 1 ? 'row' : 'rows'}
        </span>
        <Pagination
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          page={page}
          pageSize={pageSize}
          pageSizeOptions={pageSizeOptions}
          totalItems={total}
        />
      </div>
    </div>
  );
}
