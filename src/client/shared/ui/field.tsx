import type { AnyFieldApi } from '@tanstack/react-form';
import type { ReactNode } from 'react';

export interface FieldRenderProps {
  className?: string;
  'aria-invalid': boolean;
  'aria-describedby': string | undefined;
}

export interface FieldProps {
  field: AnyFieldApi;
  label?: string;
  hint?: string;
  id?: string;
  render: (props: FieldRenderProps) => ReactNode;
  className?: string;
}

const errorSources = [
  'onChange',
  'onBlur',
  'onSubmit',
  'onMount',
  'onDynamic',
  'onServer',
] as const;

function errorMessageFrom(entry: unknown): string | undefined {
  const items = Array.isArray(entry) ? entry : entry === undefined ? [] : [entry];
  for (const item of items) {
    if (typeof item === 'string') {
      return item;
    }
    if (item !== null && typeof item === 'object') {
      const message = (item as Record<string, unknown>).message;
      if (typeof message === 'string' && message.length > 0) {
        return message;
      }
    }
  }
  return undefined;
}

export function Field({ field, label, hint, id, render, className }: FieldProps) {
  const fieldId = id === undefined ? String(field.name) : id;
  const error = errorSources.reduce<string | undefined>(
    (found, source) => found ?? errorMessageFrom(field.state.meta.errorMap[source]),
    undefined,
  );
  const descriptionId = error === undefined ? undefined : `${fieldId}-error`;

  return (
    <div className={['space-y-1', className ?? ''].join(' ')}>
      {label !== undefined && (
        <label htmlFor={fieldId} className="text-sm font-medium text-foreground">
          {label}
        </label>
      )}
      {render({
        'aria-invalid': error !== undefined,
        'aria-describedby': descriptionId,
        className: undefined,
      })}
      {hint !== undefined && error === undefined && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {error !== undefined && (
        <p id={descriptionId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
