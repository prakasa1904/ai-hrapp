import { useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { z } from 'zod';

import {
  departmentDescriptionSchema,
  departmentNameSchema,
  type DepartmentResponse,
} from '../../../shared/contracts/department.contract';
import { ApiError } from '../../shared/lib/http';
import { Button } from '../../shared/ui/button';
import { Dialog } from '../../shared/ui/dialog';
import { Field } from '../../shared/ui/field';
import { Input } from '../../shared/ui/input';
import { Textarea } from '../../shared/ui/textarea';
import { useToast } from '../../shared/ui/toast/use-toast';

import { useCreateDepartment, useUpdateDepartment } from './hooks';

export type DepartmentFormMode = 'create' | 'update';

const departmentFormSchema = z.object({
  name: departmentNameSchema,
  description: departmentDescriptionSchema.optional(),
});


type FieldValidator = ({ value }: { value: unknown }) => string | undefined;

function toNullableText(value: string | null | undefined): string | null {
  return value === undefined || value === '' ? null : value;
}

function validatorsOf(schema: z.ZodTypeAny): Record<string, FieldValidator> {
  const validate: FieldValidator = ({ value }) => {
    const result = schema.safeParse(value);
    return result.success ? undefined : result.error.issues[0]?.message ?? 'Invalid value';
  };
  return { onBlur: validate, onChange: validate, onSubmit: validate };
}

export interface CreateDepartmentFormDialogProps {
  mode: 'create';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface UpdateDepartmentFormDialogProps {
  mode: 'update';
  department: DepartmentResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type DepartmentFormDialogProps = CreateDepartmentFormDialogProps | UpdateDepartmentFormDialogProps;

export function DepartmentFormDialog(props: DepartmentFormDialogProps) {
  const { mode, open, onOpenChange } = props;
  return (
    <Dialog
      className="max-w-md"
      onOpenChange={onOpenChange}
      open={open}
      title={mode === 'create' ? 'Add department' : 'Edit department'}
    >
      {open && (
        <DepartmentForm
          mode={mode}
          department={mode === 'update' ? props.department : undefined}
          onSuccess={() => { onOpenChange(false); }}
        />
      )}
    </Dialog>
  );
}

interface DepartmentFormProps {
  mode: DepartmentFormMode;
  department?: DepartmentResponse;
  onSuccess: () => void;
}

function DepartmentForm({ mode, department, onSuccess }: DepartmentFormProps) {
  const { toast } = useToast();
  const create = useCreateDepartment();
  const update = useUpdateDepartment();
  const [serverError, setServerError] = useState<string | null>(null);
  const form = useForm({
    defaultValues: {
      name: department?.name ?? '',
      description: department?.description ?? '',
    },
  });

  const submitting = create.isPending || update.isPending;

  async function handleSubmit() {
   const parsed = departmentFormSchema.safeParse(form.state.values);
    if (!parsed.success) {
      setServerError(null);
      for (const issue of parsed.error.issues) {
        const fieldName = issue.path[0];
        if (fieldName === 'name' || fieldName === 'description') {
          form.setFieldMeta(fieldName, (meta) => ({
            ...meta,
            errorMap: {
              ...meta.errorMap,
              onSubmit: [{ message: issue.message }],
            },
          }));
        } else if (fieldName === '') {
          setServerError(issue.message);
        }
      }
      return;
    }

    setServerError(null);
    const description = toNullableText(parsed.data.description);
    try {
      if (mode === 'create') {
        await create.mutateAsync({
          description,
          name: parsed.data.name,
        });
        toast({ description: parsed.data.name, tone: 'success', title: 'Department created' });
      } else if (department !== undefined) {
        await update.mutateAsync({
          id: department.id,
          patch: {
            description,
            name: parsed.data.name,
          },
        });
        toast({ description: 'Changes were saved.', tone: 'success', title: 'Department updated' });
      }
      onSuccess();
    } catch (error) {
      if (error instanceof ApiError && (error.message.includes('name') || error.message.includes('Name'))) {
        form.setFieldMeta('name', (meta) => ({
          ...meta,
          errorMap: {
            ...meta.errorMap,
            onServer: [{ message: error.message }],
          },
        }));
      } else if (error instanceof Error) {
        setServerError(error.message);
      }
    }
  }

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
      <div className="mt-2 space-y-4">
        <form.Field name="name" validators={validatorsOf(departmentFormSchema.shape.name)}>
          {(name) => (
            <Field field={name} label="Name" render={(props) => (
              <Input {...props} value={name.state.value} onChange={(event) => { name.handleChange(event.target.value); }} />
            )} />
          )}
        </form.Field>
        <form.Field name="description" validators={validatorsOf(departmentFormSchema.shape.description)}>
          {(description) => (
            <Field
              field={description}
              hint="Optional. Max 300 characters."
              label="Description"
              render={(props) => (
                <Textarea
                  {...props}
                  maxLength={300}
                  placeholder="What does this team do?"
                  value={description.state.value ?? ''}
                  onChange={(event) => { description.handleChange(event.target.value); }}
                />
              )}
            />
          )}
        </form.Field>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button disabled={submitting} onClick={() => { onSuccess(); }} type="button" variant="secondary">
          Cancel
        </Button>
        <Button disabled={submitting} loading={submitting} type="submit" variant="primary">
          {mode === 'create' ? 'Add department' : 'Save changes'}
        </Button>
      </div>
    </form>
 );
}
