import type { HTMLAttributes } from 'react';

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('');
}

export interface AvatarProps extends HTMLAttributes<HTMLDivElement> {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const sizeClasses: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-6 w-6 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-11 w-11 text-base',
};

export function Avatar({ name, size = 'md', className, ...rest }: AvatarProps) {
  return (
    <div
      {...rest}
      aria-hidden="true"
      className={[
        'flex shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 font-medium',
        sizeClasses[size],
        className ?? '',
      ].join(' ')}
    >
      {getInitials(name)}
    </div>
  );
}
