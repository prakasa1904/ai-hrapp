import { useState } from 'react';
import { useForm, useStore, type AnyFieldApi, type AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { z } from 'zod';

import { leaveTypeSchema, type CreateLeaveRequestInput } from '../../../shared/contracts/leave-request.contract';

import { ApiError } from '../../shared/lib/http';
import { fieldNameFromServerError } from '../../shared/lib/server-errors';
import { countWeekdays, formatDateRange } from '../../shared/lib/format';
import { Button } from '../../shared/ui/button';
import { Dialog } from '../../shared/ui/dialog';
import { Field } from '../../shared/ui/field';
import { Input } from '../../shared/ui/input';
import { Select } from '../../shared/ui/select';
import { Textarea } from '../../shared/ui/textarea';
import { useToast } from '../../shared/ui/toast/use-toast';

import { useCreateLeaveRequest } from './hooks';
import { LEAVE_TYPE_LABELS, type LeaveType } from './labels';
import { EmployeeSearch } from './employee-search';

const leaveFormSchema = z
  .object({
    employeeId: z.string().min(1, 'Employee is required'),
    type: leaveTypeSchema.refine((value) => value.length > 0, 'Leave type is required'),
    startDate: z.iso.date('Start date is required'),
    endDate: z.iso.date('End date is required'),
    reason: z.string().trim().max(500, 'Reason must be at most 500 characters').optional(),
  })
  .superRefine((data, context) => {
    const start = new Date(`${data.startDate}T00:00:00`);
    const end = new Date(`${data.endDate}T00:00:00`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end.getTime() < start.getTime()) {
      context.addIssue({ code: 'custom', message: 'End date must be on or after the start date', path: ['endDate'] });
    }
  });

type FieldValidator = ({ value }: { value: unknown }) => string | undefined;

function validatorsOf(schema: z.ZodTypeAny): Record<string, FieldValidator> {
  const validate: FieldValidator = ({ value }) => {
    const result = schema.safeParse(value);
    return result.success ? undefined : result.error.issues[0]?.message ?? 'Invalid value';
  };
  return { onBlur: validate, onChange: validate, onSubmit: validate };
}

function withFieldError(meta: AnyFieldLikeMetaBase, source: 'onSubmit' | 'onServer', message: string): AnyFieldLikeMetaBase {
  return {
    ...meta,
    errorMap: {
      ...meta.errorMap,
      [source]: [{ message }],
    },
  };
}

const LEAVE_FORM_FIELD_NAMES = ['employeeId', 'type', 'startDate', 'endDate', 'reason'] as const;

function isLeaveFormFieldName(value: string): value is (typeof LEAVE_FORM_FIELD_NAMES)[number] {
  return LEAVE_FORM_FIELD_NAMES.some((name) => name === value);
}


export interface NewLeaveRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewLeaveRequestDialog({ open, onOpenChange }: NewLeaveRequestDialogProps) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open} title="New leave request">
      {open && <NewLeaveRequestForm onSuccess={() => { onOpenChange(false); }} />}
    </Dialog>
  );
}

type LeaveFormValues = {
  employeeId: string;
  type: LeaveType | undefined;
  startDate: string;
  endDate: string;
  reason?: string | undefined;
};

function NewLeaveRequestForm({ onSuccess }: { onSuccess: () => void }) {
  const { toast } = useToast();
  const create = useCreateLeaveRequest();
  const [serverError, setServerError] = useState<string | null>(null);
  const today = new Date();
  const defaultEnd = new Date();
  defaultEnd.setDate(defaultEnd.getDate() + 4);
  const defaultValues: LeaveFormValues = {
    employeeId: '',
    type: undefined,
    startDate: today.toISOString().slice(0, 10),
    endDate: defaultEnd.toISOString().slice(0, 10),
    reason: undefined,
  };
  const form = useForm({ defaultValues });

  const values = useStore(form.store, (state) => state.values);
  const previewDays = countWeekdays(values.startDate, values.endDate);

  const submitting = create.isPending;

  const handleSubmit = async () => {
    const parsed = leaveFormSchema.safeParse(form.state.values);
    if (!parsed.success) {
      setServerError(null);
      for (const issue of parsed.error.issues) {
        const fieldName = issue.path[0];
        if (typeof fieldName === 'string' && isLeaveFormFieldName(fieldName)) {
          form.setFieldMeta(fieldName, (meta) => withFieldError(meta, 'onSubmit', issue.message));
        } else {
          setServerError(issue.message);
        }
      }
      return;
    }

    setServerError(null);
    try {
      const input: CreateLeaveRequestInput = {
        employeeId: parsed.data.employeeId,
        type: parsed.data.type,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        reason: parsed.data.reason === undefined || parsed.data.reason === '' ? undefined : parsed.data.reason,
      };
      await create.mutateAsync(input);
      toast({ description: 'The leave request was submitted and is pending approval.', tone: 'success', title: 'Leave request created' });
      onSuccess();
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldName = fieldNameFromServerError(error);
        if (fieldName !== undefined && isLeaveFormFieldName(fieldName)) {
          form.setFieldMeta(fieldName, (meta) => withFieldError(meta, 'onServer', error.message));
          setServerError(null);
        } else {
          setServerError(error.message);
        }
      } else if (error instanceof Error) {
        setServerError(error.message);
      }
    }
  };

  const textInput = <TField extends AnyFieldApi>(field: TField, label: string, inputProps?: Record<string, unknown>) => (
    <Field key={String(field.name)} field={field} label={label} render={(props) => <Input {...props} {...inputProps} value={field.state.value as string} onChange={(event) => { field.handleChange(event.target.value); }} />} />
  );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void handleSubmit();
      }}
    >
      {serverError !== null && (
        <p className="rounded-md border border-danger bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
          {serverError}
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <form.Field name="employeeId" validators={validatorsOf(leaveFormSchema.shape.employeeId)}>
          {(employeeId) => (
            <Field field={employeeId} label="Employee" render={(props) => (
              <EmployeeSearch
                aria-describedby={props['aria-describedby']}
                aria-invalid={props['aria-invalid']}
                className={props.className}
                onSelect={(id) => { employeeId.handleChange(id); }}
                value={employeeId.state.value ?? ''}
              />
            )} />
          )}
        </form.Field>
        <form.Field name="type" validators={validatorsOf(leaveFormSchema.shape.type)}>
          {(type) => (
            <Field field={type} label="Leave type" render={(props) => (
              <Select
                {...props}
                onChange={(event) => { type.handleChange(event.target.value as LeaveType); }}
                value={type.state.value ?? ''}
              >
                <option value="" disabled>
                  Select a type
                </option>
                {leaveTypeSchema.options.map((option) => (
                  <option key={option} value={option}>
                    {LEAVE_TYPE_LABELS[option]}
                  </option>
                ))}
              </Select>
            )} />
          )}
        </form.Field>
        <form.Field name="startDate" validators={validatorsOf(leaveFormSchema.shape.startDate)}>
          {(startDate) => textInput(startDate, 'Start date', { type: 'date' })}
        </form.Field>
        <form.Field name="endDate" validators={validatorsOf(leaveFormSchema.shape.endDate)}>
          {(endDate) => textInput(endDate, 'End date', { type: 'date' })}
        </form.Field>
        <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-xs text-muted-foreground">
            {values.startDate !== '' && values.endDate !== ''
              ? `${formatDateRange(values.startDate, values.endDate)} · ${previewDays} ${previewDays === 1 ? 'weekday' : 'weekdays'}`
              : 'Pick the start and end dates to preview the number of weekdays.'}
          </span>
          <span className="shrink-0 text-xs font-medium text-primary">
            {previewDays > 0 ? `${previewDays} weekdays` : undefined}
          </span>
        </div>
        <form.Field name="reason" validators={validatorsOf(leaveFormSchema.shape.reason)}>
          {(reason) => (
            <Field
              field={reason}
              label="Reason (optional)"
              render={(props) => (
                <Textarea
                  {...props}
                  onChange={(event) => { reason.handleChange(event.target.value); }}
                  placeholder="e.g. Family visit, medical appointment, rest and recovery."
                  value={reason.state.value ?? ''}
                />
              )}
            />
          )}
        </form.Field>
        <div className="text-xs text-muted-foreground sm:col-span-2">
          Only Monday–Friday dates count toward the total. Requests that overlap existing pending or approved leave are rejected.
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button disabled={submitting} onClick={() => { onSuccess(); }} type="button" variant="secondary">
          Cancel
        </Button>
        <Button disabled={submitting} loading={submitting} type="submit" variant="primary">
          Submit request
        </Button>
      </div>
    </form>
  );
}
