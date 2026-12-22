import { useState } from 'react';
import { Link } from '@tanstack/react-router';

import { Building, PenLine, Trash2 } from 'lucide-react';

import type { DepartmentResponse } from '../../../shared/contracts/department.contract';
import { Badge } from '../../shared/ui/badge';
import { Card, CardBody, CardHeader, CardDescription, CardTitle } from '../../shared/ui/card';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { IconButton } from '../../shared/ui/icon-button';
import { useToast } from '../../shared/ui/toast/use-toast';

import { useDeleteDepartment } from './hooks';
import { DepartmentFormDialog } from './department-form';

export function DepartmentCard({ department }: { department: DepartmentResponse }) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const del = useDeleteDepartment();
  const { toast } = useToast();

  async function handleDelete() {
    try {
      await del.mutateAsync(department.id);
      setDeleteOpen(false);
      toast({
        description: `${department.name} was removed from the organisation chart.`,
        tone: 'success',
        title: 'Department deleted',
      });
    } catch (error) {
      if (error instanceof Error) {
        toast({ description: error.message, tone: 'error', title: 'Could not delete department' });
      }
    }
  }

  return (
    <Card>
      <CardHeader className="p-5 pb-3">
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="shrink-0 grid place-items-center rounded-lg bg-indigo-50 p-2 text-indigo-600">
            <Building aria-hidden="true" size={18} strokeWidth={2} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <CardTitle className="min-w-0 truncate">{department.name}</CardTitle>
              <div className="flex shrink-0 items-center gap-1">
                <IconButton
                  aria-label="Edit department"
                  icon={PenLine}
                  onClick={() => { setEditOpen(true); }}
                />
                <IconButton
                  aria-label="Delete department"
                  icon={Trash2}
                  onClick={() => { setDeleteOpen(true); }}
                />
              </div>
            </div>
            {department.description !== null && department.description !== undefined && department.description !== '' && (
              <CardDescription className="mt-1 line-clamp-2">{department.description}</CardDescription>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody className="px-5 pb-5 pt-0">
        <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
          <Badge className="whitespace-nowrap" tone="indigo">{department.employeeCount} {department.employeeCount === 1 ? 'employee' : 'employees'}</Badge>
          <Link
            className="text-sm font-semibold text-primary hover:underline"
            search={{ departmentId: department.id }}
            to="/employees"
          >
            View employees
          </Link>
        </div>
      </CardBody>
      <DepartmentFormDialog department={department} mode="update" onOpenChange={setEditOpen} open={editOpen} />
      <ConfirmDialog
        confirmLabel="Delete department"
        description={`This permanently deletes ${department.name}. Departments that still have employees cannot be deleted.`}
        destructive
        onConfirm={() => {
          void handleDelete();
        }}
        onOpenChange={setDeleteOpen}
        open={deleteOpen}
        title="Delete department"
      />
    </Card>
  );
}
