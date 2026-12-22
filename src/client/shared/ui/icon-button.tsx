import type { LucideIcon } from 'lucide-react';

import { Button, type ButtonProps } from './button';

export interface IconButtonProps extends Omit<ButtonProps, 'children'> {
  icon: LucideIcon;
  size?: 'sm' | 'md';
}

export function IconButton({
  icon: Icon,
  size = 'sm',
  className,
  ...props
}: IconButtonProps) {
  return (
    <Button
      {...props}
      className={['shrink-0', className ?? ''].join(' ')}
      size={size}
      variant="secondary"
    >
      <Icon aria-hidden="true" size={size === 'sm' ? 16 : 18} strokeWidth={1.75} />
    </Button>
  );
}
