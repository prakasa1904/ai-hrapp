import { useState } from 'react';

import { PageHeader } from '../../shared/ui/page-header';
import { Button } from '../../shared/ui/button';
import { ErrorState } from '../../shared/ui/error-state';
import { Skeleton } from '../../shared/ui/skeleton';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { useToast } from '../../shared/ui/toast/use-toast';

import { useEmployee, useTerminateEmployee } from './hooks';
import { EmployeeFormDialog } from './employee-form';
import { EmployeeContactCard, EmployeeCompensationCard, EmployeeEmploymentCard } from './info-cards';
import { EmployeeProfileHeader } from './profile-header';
import { LeaveHistory } from './leave-history';

export function EmployeeDetailPage({ employeeId }: { employeeId: string }) {
  const employee = useEmployee(employeeId);
  const terminate = useTerminateEmployee();
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);

  async function handleTerminate() {
    try {
      await terminate.mutateAsync(employeeId);
      setTerminateOpen(false);
      toast({
        description: 'The employee record is now marked as terminated.',
        tone: 'success',
        title: 'Employee terminated',
      });
    } catch (error) {
      if (error instanceof Error) {
        toast({ description: error.message, tone: 'error', title: 'Could not terminate employee' });
      }
    }
  }

  if (employee.isLoading) {
    return <DetailSkeleton />;
  }

  if (employee.data === undefined || (employee.isError && employee.data === undefined)) {
    return (
      <ErrorState
        message={employee.error?.message ?? 'Unknown error'}
        onRetry={() => {
          void employee.refetch();
        }}
      />
    );
  }

  const employeeData = employee.data;
  const name = `${employeeData.firstName} ${employeeData.lastName}`;

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <div className="flex items-center gap-2">
            <Button onClick={() => { setEditOpen(true); }} size="sm" variant="secondary">
              Edit
            </Button>
            {employeeData.status !== 'terminated' && (
              <Button onClick={() => { setTerminateOpen(true); }} size="sm" variant="danger">
                Terminate
              </Button>
            )}
          </div>
        }
        description="Full profile, contacts and time-off history"
        title={name}
      />
      <EmployeeProfileHeader employee={employeeData} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <EmployeeContactCard employee={employeeData} />
        <EmployeeEmploymentCard employee={employeeData} />
        <EmployeeCompensationCard employee={employeeData} />
      </div>
      <LeaveHistory employeeId={employeeId} employeeName={name} />
      <EmployeeFormDialog employee={employeeData} mode="update" onOpenChange={setEditOpen} open={editOpen} />
      <ConfirmDialog
        confirmLabel="Terminate"
        description={`This marks ${name} as terminated and removes them from active directories. This action cannot be undone.`}
        destructive
        onConfirm={() => handleTerminate()}
        onOpenChange={setTerminateOpen}
        open={terminateOpen}
        title="Terminate employee"
      />
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="pb-5">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="mt-2 h-4 w-96" />
      </div>
      <Skeleton className="h-24 w-full rounded-xl border border-border bg-white shadow-card" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Skeleton className="h-48 w-full rounded-xl border border-border bg-white shadow-card" />
        <Skeleton className="h-48 w-full rounded-xl border border-border bg-white shadow-card" />
        <Skeleton className="h-48 w-full rounded-xl border border-border bg-white shadow-card" />
      </div>
      <Skeleton className="h-72 w-full rounded-xl border border-border bg-white shadow-card" />
    </div>
  );
}
