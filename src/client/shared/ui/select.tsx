import { ChevronDown } from 'lucide-react';
import type { SelectHTMLAttributes } from 'react';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  placeholder?: string;
}

export function Select({ placeholder, className, ...props }: SelectProps) {
  return (
    <div className={['relative', className ?? ''].join(' ')}>
      <select
        {...props}
        className={[
          'flex h-10 w-full appearance-none rounded-md border border-border bg-surface px-3 pr-10 text-sm leading-none text-foreground outline-none transition-colors',
          'focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-50',
        ].join(' ')}
      >
        {placeholder !== undefined && (
          <option disabled hidden value="">
            {placeholder}
          </option>
        )}
        {props.children}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} strokeWidth={1.75} />
    </div>
  );
}
