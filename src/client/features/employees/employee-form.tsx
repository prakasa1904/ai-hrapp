import { useEffect, useRef, useState } from 'react';
import { useForm, useStore, type AnyFieldLikeMetaBase } from '@tanstack/react-form';
import { z } from 'zod';

import {
  employmentStatusSchema,
  employmentTypeSchema,
  type EmployeeResponse,
  type UpdateEmployeeInput,
} from '../../../shared/contracts/employee.contract';

import { ApiError } from '../../shared/lib/http';
import { fieldNameFromServerError } from '../../shared/lib/server-errors';
import { Button } from '../../shared/ui/button';
import { Dialog } from '../../shared/ui/dialog';
import { Field } from '../../shared/ui/field';
import { Input } from '../../shared/ui/input';
import { Select } from '../../shared/ui/select';
import { Skeleton } from '../../shared/ui/skeleton';
import { useToast } from '../../shared/ui/toast/use-toast';

import {
  useAllDepartments,
  useCreateEmployee,
  useDepartmentActiveEmployees,
  useUpdateEmployee,
} from './hooks';

export type EmployeeFormMode = 'create' | 'update';

const EMPLOYEE_FIELD_NAMES = [
  'firstName',
  'lastName',
  'email',
  'phone',
  'jobTitle',
  'departmentId',
  'managerId',
  'employmentType',
  'hireDate',
  'salary',
] as const;

type EmployeeFieldName = (typeof EMPLOYEE_FIELD_NAMES)[number];

function isEmployeeFieldName(value: string): value is EmployeeFieldName {
  return EMPLOYEE_FIELD_NAMES.some((name) => name === value);
}

const employeeFormSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(50, 'First name must be at most 50 characters'),
  lastName: z.string().trim().min(1, 'Last name is required').max(50, 'Last name must be at most 50 characters'),
  email: z.string().trim().min(1, 'Email is required').max(100, 'Email must be at most 100 characters'),
  phone: z.string().trim().max(30, 'Phone must be at most 30 characters'),
  jobTitle: z.string().trim().min(1, 'Job title is required').max(100, 'Job title must be at most 100 characters'),
  departmentId: z.string().min(1, 'Department is required'),
  managerId: z.string().optional(),
  employmentType: employmentTypeSchema,
  status: employmentStatusSchema.optional(),
  hireDate: z.iso.date('Hire date is required'),
  salary: z
    .string()
    .trim()
    .min(1, 'Salary is required')
    .refine((value) => /^\d+$/.test(value), 'Salary must be a whole number')
    .refine((value) => Number(value) >= 0, 'Salary must be non-negative')
    .refine((value) => Number(value) <= 1_000_000_000_000, 'Salary must be at most 1,000,000,000,000'),
});

export type EmployeeFormValues = z.input<typeof employeeFormSchema>;
type EmployeeFormData = z.infer<typeof employeeFormSchema>;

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


function createInitialValues(mode: EmployeeFormMode, employee?: EmployeeResponse): EmployeeFormValues {
  if (mode === 'create') {
    const today = new Date();
    return {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      jobTitle: '',
      departmentId: '',
      managerId: undefined,
      employmentType: 'full_time',
      status: undefined,
      hireDate: today.toISOString().slice(0, 10),
      salary: '',
    };
  }
  return employeeToFormValues(employee as EmployeeResponse);
}

function employeeToFormValues(employee: EmployeeResponse): EmployeeFormValues {
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    email: employee.email,
    phone: employee.phone ?? '',
    jobTitle: employee.jobTitle,
    departmentId: employee.departmentId,
    managerId: employee.managerId ?? '',
    employmentType: employee.employmentType,
    status: employee.status,
    hireDate: employee.hireDate,
    salary: String(employee.salary),
  };
}

function toCreatePayload(data: EmployeeFormData) {
  return {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone === '' ? undefined : data.phone,
    jobTitle: data.jobTitle,
    departmentId: data.departmentId,
    managerId: data.managerId === undefined || data.managerId === '' ? undefined : data.managerId,
    employmentType: data.employmentType,
    hireDate: data.hireDate,
    salary: Number(data.salary),
  };
}

function toUpdatePayload(data: EmployeeFormData): UpdateEmployeeInput {
  return {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    phone: data.phone === '' ? null : data.phone,
    jobTitle: data.jobTitle,
    departmentId: data.departmentId,
    managerId: data.managerId === undefined || data.managerId === '' ? null : data.managerId,
    employmentType: data.employmentType,
    status: data.status,
    hireDate: data.hireDate,
    salary: Number(data.salary),
  };
}

export interface CreateEmployeeFormDialogProps {
  mode: 'create';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export interface UpdateEmployeeFormDialogProps {
  mode: 'update';
  employee: EmployeeResponse;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export type EmployeeFormDialogProps = CreateEmployeeFormDialogProps | UpdateEmployeeFormDialogProps;

export function EmployeeFormDialog(props: EmployeeFormDialogProps) {
  const { mode, open, onOpenChange } = props;
  return (
    <Dialog
      className="max-w-2xl"
      onOpenChange={onOpenChange}
      open={open}
      title={mode === 'create' ? 'Add employee' : 'Edit employee'}
    >
      {open && (
        <EmployeeForm
          mode={mode}
          employee={mode === 'update' ? props.employee : undefined}
          onSuccess={() => { onOpenChange(false); }}
        />
      )}
    </Dialog>
  );
}

interface EmployeeFormProps {
  mode: EmployeeFormMode;
  employee?: EmployeeResponse;
  onSuccess: () => void;
}

function EmployeeForm({ mode, employee, onSuccess }: EmployeeFormProps) {
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const create = useCreateEmployee();
  const update = useUpdateEmployee();
  const departments = useAllDepartments();
  const form = useForm({
    defaultValues: createInitialValues(mode, employee),
  });
  const departmentId = useStore(form.store, (state) => state.values.departmentId);
  const departmentEmployees = useDepartmentActiveEmployees(departmentId === '' ? undefined : departmentId);
  const previousDepartmentId = useRef<string | undefined>(departmentId);

  useEffect(() => {
    if (previousDepartmentId.current !== undefined && previousDepartmentId.current !== departmentId) {
      form.setFieldValue('managerId', '');
    }
    previousDepartmentId.current = departmentId;
  }, [departmentId, form]);

  const submitting = create.isPending || update.isPending;

  const handleSubmit = async () => {
    const parsed = employeeFormSchema.safeParse(form.state.values);
    if (!parsed.success) {
      setServerError(null);
      for (const issue of parsed.error.issues) {
        const fieldName = issue.path[0];
        if (typeof fieldName === 'string' && isEmployeeFieldName(fieldName)) {
          form.setFieldMeta(fieldName, (meta) => withFieldError(meta, 'onSubmit', issue.message));
        } else {
          setServerError(issue.message);
        }
      }
      return;
    }

    setServerError(null);
    try {
      if (mode === 'create') {
        await create.mutateAsync(toCreatePayload(parsed.data));
        toast({
          description: `${parsed.data.firstName} ${parsed.data.lastName} was added to the directory.`,
          tone: 'success',
          title: 'Employee added',
        });
      } else if (employee !== undefined) {
        await update.mutateAsync({ id: employee.id, patch: toUpdatePayload(parsed.data) });
        toast({ description: 'Changes were saved.', tone: 'success', title: 'Employee updated' });
      }
      onSuccess();
    } catch (error) {
      if (error instanceof ApiError) {
        const fieldName = fieldNameFromServerError(error);
        if (fieldName !== undefined && isEmployeeFieldName(fieldName)) {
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
      <div className={['grid grid-cols-1 gap-4 sm:grid-cols-2', 'mt-2'].join(' ')}>
        <form.Field name="firstName" validators={validatorsOf(employeeFormSchema.shape.firstName)}>
          {(firstName) => (
            <Field field={firstName} label="First name" render={(props) => <Input {...props} value={firstName.state.value} onChange={(event) => { firstName.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="lastName" validators={validatorsOf(employeeFormSchema.shape.lastName)}>
          {(lastName) => (
            <Field field={lastName} label="Last name" render={(props) => <Input {...props} value={lastName.state.value} onChange={(event) => { lastName.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="email" validators={validatorsOf(employeeFormSchema.shape.email)}>
          {(email) => (
            <Field field={email} label="Email" render={(props) => <Input {...props} type="email" value={email.state.value} onChange={(event) => { email.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="phone" validators={validatorsOf(employeeFormSchema.shape.phone)}>
          {(phone) => (
            <Field field={phone} label="Phone" render={(props) => <Input {...props} type="tel" value={phone.state.value} onChange={(event) => { phone.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="jobTitle" validators={validatorsOf(employeeFormSchema.shape.jobTitle)}>
          {(jobTitle) => (
            <Field field={jobTitle} label="Job title" render={(props) => <Input {...props} value={jobTitle.state.value} onChange={(event) => { jobTitle.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="departmentId" validators={validatorsOf(employeeFormSchema.shape.departmentId)}>
          {(departmentField) => (
            <Field field={departmentField} label="Department" render={(props) => (
              departments.isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select {...props} value={departmentField.state.value} onChange={(event) => { departmentField.handleChange(event.target.value); }}>
                  <option value="">Select a department</option>
                  {departments.data?.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                    </option>
                  ))}
                </Select>
              )
            )} />
          )}
        </form.Field>
        <form.Field name="managerId">
          {(managerField) => (
            <Field field={managerField} label="Manager" render={(props) => (
              departmentEmployees.isLoading ? (
                <Skeleton className="h-10 w-full" />
              ) : (
                <Select {...props} value={managerField.state.value ?? ''} onChange={(event) => { managerField.handleChange(event.target.value === '' ? undefined : event.target.value); }}>
                  <option value="">No manager</option>
                  {departmentEmployees.data?.map((managerOption) => (
                    <option key={managerOption.id} value={managerOption.id}>
                      {managerOption.firstName} {managerOption.lastName}
                    </option>
                  ))}
                </Select>
              )
            )} />
          )}
        </form.Field>
        <form.Field name="employmentType">
          {(employmentType) => (
            <Field field={employmentType} label="Employment type" render={(props) => (
              <Select {...props} value={employmentType.state.value} onChange={(event) => { employmentType.handleChange(event.target.value as z.infer<typeof employmentTypeSchema>); }}>
                {employmentTypeSchema.options.map((option) => (
                  <option key={option} value={option}>
                    {option === 'full_time' ? 'Full time' : option === 'part_time' ? 'Part time' : option}
                  </option>
                ))}
              </Select>
            )} />
          )}
        </form.Field>
        {mode === 'update' && (
          <form.Field name="status" validators={validatorsOf(employeeFormSchema.shape.status)}>
            {(status) => (
              <Field field={status} label="Status" render={(props) => (
                <Select {...props} value={status.state.value ?? ''} onChange={(event) => { status.handleChange(event.target.value as z.infer<typeof employmentStatusSchema>); }}>
                  {employmentStatusSchema.options.map((option) => (
                    <option key={option} value={option}>
                      {option === 'on_leave' ? 'On leave' : option === 'terminated' ? 'Terminated' : 'Active'}
                    </option>
                  ))}
                </Select>
              )} />
            )}
          </form.Field>
        )}
        <form.Field name="hireDate" validators={validatorsOf(employeeFormSchema.shape.hireDate)}>
          {(hireDate) => (
            <Field field={hireDate} label="Hire date" render={(props) => <Input {...props} type="date" value={hireDate.state.value} onChange={(event) => { hireDate.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <form.Field name="salary" validators={validatorsOf(employeeFormSchema.shape.salary)}>
          {(salary) => (
            <Field field={salary} label="Salary (IDR per month)" render={(props) => <Input {...props} type="number" min={0} step={1} value={salary.state.value} onChange={(event) => { salary.handleChange(event.target.value); }} />} />
          )}
        </form.Field>
        <div className="sm:col-span-2 text-xs text-muted-foreground">
          Salary is the gross monthly amount in Indonesian Rupiah.
        </div>
      </div>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          disabled={submitting}
          onClick={() => { onSuccess(); }}
          type="button"
          variant="secondary"
        >
          Cancel
        </Button>
        <Button disabled={submitting} loading={submitting} type="submit" variant="primary">
          {mode === 'create' ? 'Add employee' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
