import { useState } from 'react';

import type { LeaveRequestResponse } from '../../../shared/contracts/leave-request.contract';

import { Button } from '../../shared/ui/button';
import { ConfirmDialog } from '../../shared/ui/confirm-dialog';
import { Dialog } from '../../shared/ui/dialog';
import { Textarea } from '../../shared/ui/textarea';
import { useToast } from '../../shared/ui/toast/use-toast';

import { useApproveLeaveRequest, useCancelLeaveRequest, useRejectLeaveRequest } from './hooks';

export function LeaveReviewActions({ leaveRequest }: { leaveRequest: LeaveRequestResponse }) {
  const { toast } = useToast();
  const approve = useApproveLeaveRequest();
  const reject = useRejectLeaveRequest();
  const cancel = useCancelLeaveRequest();
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);

  const noteOf = (request: LeaveRequestResponse): string => {
    return `${request.employeeName} · ${request.type} · ${request.days} day${request.days === 1 ? '' : 's'}`;
  };

  const handleApprove = async () => {
    try {
      await approve.mutateAsync(leaveRequest.id);
      setApproveOpen(false);
      toast({ description: `${noteOf(leaveRequest)} is now approved.`, tone: 'success', title: 'Leave request approved' });
    } catch (error) {
      if (error instanceof Error) {
        toast({ description: error.message, tone: 'error', title: 'Could not approve request' });
      }
    }
  };

  const handleReject = async () => {
    try {
      await reject.mutateAsync({ id: leaveRequest.id, reviewNote: rejectNote.trim() });
      setRejectOpen(false);
      setRejectNote('');
      toast({ description: `${noteOf(leaveRequest)} was rejected.`, tone: 'success', title: 'Leave request rejected' });
    } catch (error) {
      if (error instanceof Error) {
        toast({ description: error.message, tone: 'error', title: 'Could not reject request' });
      }
    }
  };

  const handleCancel = async () => {
    try {
      await cancel.mutateAsync(leaveRequest.id);
      setCancelOpen(false);
      toast({ description: `${noteOf(leaveRequest)} was cancelled.`, tone: 'success', title: 'Leave request cancelled' });
    } catch (error) {
      if (error instanceof Error) {
        toast({ description: error.message, tone: 'error', title: 'Could not cancel request' });
      }
    }
  };

  const setRejectOpenState = (open: boolean) => {
    if (open) {
      setRejectNote('');
    }
    setRejectOpen(open);
  };

  const pending = approve.isPending || reject.isPending || cancel.isPending;

  return (
    <>
      <div className="flex items-center gap-2">
        <Button disabled={pending} size="sm" variant="secondary" onClick={() => { setApproveOpen(true); }}>
          Approve
        </Button>
        <Button disabled={pending} size="sm" variant="secondary" onClick={() => { setRejectOpenState(true); }}>
          Reject
        </Button>
        <Button disabled={pending} size="sm" variant="ghost" onClick={() => { setCancelOpen(true); }}>
          Cancel
        </Button>
      </div>
      <ConfirmDialog
        confirmLabel="Approve"
        description={`Approve ${noteOf(leaveRequest)}? The employee will be notified.`}
        onConfirm={() => handleApprove()}
        onOpenChange={setApproveOpen}
        open={approveOpen}
        title="Approve leave request"
      />
      <Dialog onOpenChange={setRejectOpenState} open={rejectOpen} title="Reject leave request">
        <p className="text-sm text-muted-foreground">Add a required note explaining why this request is rejected.</p>
        <Textarea
          aria-label="Rejection note"
          className="mt-4"
          disabled={pending}
          onChange={(event) => { setRejectNote(event.target.value); }}
          placeholder="e.g. Too many teammates already off on those dates."
          value={rejectNote}
        />
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button disabled={pending} onClick={() => { setRejectOpenState(false); }} type="button" variant="secondary">
            Cancel
          </Button>
          <Button disabled={rejectNote.trim() === '' || pending} loading={pending} onClick={() => { void handleReject(); }} variant="danger">
            Reject request
          </Button>
        </div>
      </Dialog>
      <ConfirmDialog
        confirmLabel="Cancel"
        description={`Cancel ${noteOf(leaveRequest)}? The employee will be notified.`}
        onConfirm={() => handleCancel()}
        onOpenChange={setCancelOpen}
        open={cancelOpen}
        title="Cancel leave request"
      />
    </>
  );
}
