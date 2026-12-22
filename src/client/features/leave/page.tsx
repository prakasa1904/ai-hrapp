import { useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { DataTable } from '../../shared/ui/data-table';
import { Button } from '../../shared/ui/button';
import { ErrorState } from '../../shared/ui/error-state';
import { PageHeader } from '../../shared/ui/page-header';

import { leaveColumns } from './columns';
import { LeaveToolbar } from './toolbar';
import { NewLeaveRequestDialog } from './new-leave-request-dialog';
import { useLeaveRequests } from './hooks';

export function LeavePage() {
  const search = useSearch({ from: '/leave' });
  const navigate = useNavigate({ from: '/leave' });
  const list = useLeaveRequests(search);
  const [createOpen, setCreateOpen] = useState(false);

  const changePage = (page: number) => {
    void navigate({ replace: true, search: { ...search, page, pageSize: search.pageSize } });
  };

  const changePageSize = (pageSize: number) => {
    void navigate({ replace: true, search: { ...search, page: 1, pageSize } });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        actions={
          <Button onClick={() => { setCreateOpen(true); }} variant="primary">
            New request
          </Button>
        }
        description="Review time-off requests, track balances and record decisions"
        title="Leave"
      />
      <div className="rounded-xl border border-border bg-white shadow-card">
        <div className="p-4">
          <LeaveToolbar />
        </div>
      </div>
      {list.isError && list.data === undefined ? (
        <ErrorState
          message={list.error === null || list.error === undefined ? 'Unknown error' : list.error.message}
          onRetry={() => {
            void list.refetch();
          }}
        />
      ) : (
        <div className="overflow-x-auto">
          <DataTable
            columns={leaveColumns()}
            data={list.data?.items ?? []}
            emptyLabel="No leave requests match the current filters."
            enableSorting={false}
            loading={list.isLoading}
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
            onSortingChange={() => undefined}
            sorting={[]}
            page={search.page}
            pageSize={search.pageSize}
            pageSizeOptions={[10, 20, 50]}
            total={list.data?.total ?? 0}
          />
        </div>
      )}
      <NewLeaveRequestDialog onOpenChange={setCreateOpen} open={createOpen} />
    </div>
  );
}
