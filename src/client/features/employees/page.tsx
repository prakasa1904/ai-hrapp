import { useMemo, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import type { SortingState } from '@tanstack/react-table';

import { PageHeader } from '../../shared/ui/page-header';
import { Button } from '../../shared/ui/button';
import { ErrorState } from '../../shared/ui/error-state';
import { DataTable } from '../../shared/ui/data-table';

import { EmployeesToolbar } from './toolbar';
import { columnIdForSort, employeeColumns, sortFromSortingState } from './columns';
import { useEmployees, useAllDepartments } from './hooks';
import { EmployeeFormDialog } from './employee-form';
import type { EmployeeListItem } from './api';

export function EmployeesPage() {
  const search = useSearch({ from: '/employees' });
  const navigate = useNavigate({ from: '/employees' });
  const list = useEmployees(search);
  const departments = useAllDepartments();
  const [createOpen, setCreateOpen] = useState(false);

  const sorting = useMemo<SortingState>(() => {
    if (search.sort === undefined || search.order === undefined) {
      return [];
    }
    const columnId = columnIdForSort(search.sort);
    return columnId === undefined ? [] : [{ desc: search.order === 'desc', id: columnId }];
  }, [search.order, search.sort]);

  const handleSortingChange = (nextSorting: SortingState) => {
    const sort = sortFromSortingState(nextSorting);
    if (sort !== undefined) {
      void navigate({
        replace: true,
        search: { ...search, ...sort, page: 1 },
      });
    }
  };

 const handleRowClick = (employee: EmployeeListItem) => {
   void navigate({
     to: '/employees/$employeeId',
     params: { employeeId: employee.id },
   });
 };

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
            Add employee
          </Button>
        }
        description="Search, filter and manage the people directory"
        title="Employees"
      />
      <div className="rounded-xl border border-border bg-white shadow-card">
        <div className="p-4">
          <EmployeesToolbar />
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
            columns={employeeColumns({ departments: departments.data ?? [] })}
            data={list.data?.items ?? []}
            emptyLabel="No employees match the current filters."
            loading={list.isLoading}
            onRowClick={handleRowClick}
            onPageChange={changePage}
            onPageSizeChange={changePageSize}
            onSortingChange={handleSortingChange}
            page={search.page}
            pageSize={search.pageSize}
            pageSizeOptions={[10, 20, 50]}
            sorting={sorting}
            total={list.data?.total ?? 0}
          />
        </div>
      )}
      <EmployeeFormDialog mode="create" onOpenChange={setCreateOpen} open={createOpen} />
    </div>
  );
}
