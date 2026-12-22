import { useState, type ReactNode } from 'react';

import { Button } from './button';
import { Dialog } from './dialog';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void | Promise<void>;
  onOpenChange?: (open: boolean) => void;
  destructive?: boolean;
  confirmButton?: ReactNode;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onOpenChange,
  destructive = false,
  confirmButton,
}: ConfirmDialogProps) {
  const [confirmPending, setConfirmPending] = useState(false);

  const handleConfirm = () => {
    setConfirmPending(true);
    const finish = () => {
      setConfirmPending(false);
      onOpenChange?.(false);
    };
    const result = onConfirm();
    if (result instanceof Promise) {
      void result.then(finish, finish);
    } else {
      finish();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      {description !== undefined && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          variant="secondary"
          disabled={confirmPending}
          onClick={() => onOpenChange?.(false)}
        >
          {cancelLabel}
        </Button>
        {confirmButton !== undefined ? (
          <div className="w-full sm:w-auto">{confirmButton}</div>
        ) : (
          <Button
            variant={destructive ? 'danger' : 'primary'}
            disabled={confirmPending}
            loading={confirmPending}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        )}
      </div>
    </Dialog>
  );
}
