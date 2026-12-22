import { useState } from 'react';

import { Users } from 'lucide-react';

import { PageHeader } from '../../shared/ui/page-header';
import { Button } from '../../shared/ui/button';
import { EmptyState } from '../../shared/ui/empty-state';
import { ErrorState } from '../../shared/ui/error-state';

import { useAllDepartments } from './hooks';
import { DepartmentCard } from './department-card';
import { DepartmentFormDialog } from './department-form';

function DepartmentSkeleton() {
  return (
    <div aria-hidden="true" className="rounded-xl border border-border bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="h-6 w-40 rounded-md bg-muted" />
        <div className="h-8 w-16 gap-1 rounded-md bg-muted" />
      </div>
      <div className="mt-3 h-4 w-full rounded-md bg-muted" />
      <div className="mt-2 h-3 w-2/3 rounded-md bg-muted" />
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
        <div className="h-6 w-24 rounded-full bg-muted" />
        <div className="h-4 w-20 rounded-md bg-muted" />
      </div>
    </div>
  );
}

export function DepartmentsPage() {
  const departments = useAllDepartments();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button onClick={() => { setCreateOpen(true); }} variant="primary">
            Add department
          </Button>
        }
        description="Organise teams and structure the organisation"
        title="Departments"
      />
      {departments.isError && departments.data === undefined ? (
        <ErrorState
          message={departments.error?.message ?? 'Unknown error'}
          onRetry={() => {
            void departments.refetch();
          }}
        />
      ) : departments.isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 6 }, (_, index) => (
            <DepartmentSkeleton key={`department-${index}`} />
          ))}
        </div>
      ) : departments.data !== undefined && departments.data.length === 0 ? (
        <EmptyState
          action={
            <Button onClick={() => { setCreateOpen(true); }} variant="primary">
              Create your first department
            </Button>
          }
          description="Departments group employees so you can report on headcount, ownership and time-off."
          icon={<Users aria-hidden="true" className="h-8 w-8 text-muted-foreground" />}
          title="No departments yet"
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {departments.data?.map((department) => (
            <DepartmentCard department={department} key={department.id} />
          ))}
        </div>
      )}
      <DepartmentFormDialog mode="create" onOpenChange={setCreateOpen} open={createOpen} />
    </div>
  );
}
