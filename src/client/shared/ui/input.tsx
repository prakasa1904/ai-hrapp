import type { InputHTMLAttributes } from 'react';

const base =
  'flex h-10 w-full rounded-md border border-border bg-surface px-3 text-sm leading-none text-foreground outline-none transition-colors';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return (
    <input
      {...rest}
      className={[
        base,
        'placeholder:text-muted-foreground',
        'hover:border-slate-300',
        'focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        className ?? '',
      ].join(' ')}
    />
  );
}
