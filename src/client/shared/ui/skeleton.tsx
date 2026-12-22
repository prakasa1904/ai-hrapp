import type { HTMLAttributes } from 'react';

export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      role="presentation"
      {...rest}
      className={['animate-pulse rounded-md bg-muted', className ?? ''].join(' ')}
    />
  );
}
