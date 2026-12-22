import type { ReactNode } from 'react';

export interface CardProps {
  children?: ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div className={['bg-surface rounded-xl border border-border shadow-card', className ?? ''].join(' ')}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className }: CardProps) {
  return (
    <div className={['flex items-start gap-3', className ?? ''].join(' ')}>{children}</div>
  );
}

export function CardTitle({ children, className }: CardProps) {
  return (
    <h3 className={['text-lg font-semibold tracking-tight', className ?? ''].join(' ')}>{children}</h3>
  );
}

export function CardDescription({ children, className }: CardProps) {
  return (
    <p className={['text-sm text-muted-foreground', className ?? ''].join(' ')}>{children}</p>
  );
}

export function CardBody({ children, className }: CardProps) {
  return <div className={['px-6 pb-6', className ?? ''].join(' ')}>{children}</div>;
}

Card.Header = CardHeader;
Card.Title = CardTitle;
Card.Description = CardDescription;
Card.Body = CardBody;
