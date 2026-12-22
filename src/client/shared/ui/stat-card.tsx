import type { ReactNode } from 'react';
import { createElement } from 'react';
import type { LucideIcon } from 'lucide-react';

import { Card, CardBody } from './card';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
}

export function StatCard({ label, value, description, icon: Icon }: StatCardProps) {
  return (
    <Card>
      <CardBody className="flex items-center justify-between gap-4 pt-5 pb-5">
        <div className="space-y-0.5">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold tabular-nums tracking-tight text-foreground">{value}</p>
          {description !== undefined && (
            <p className="text-xs text-muted-foreground">{description}</p>
          )}
        </div>
        {Icon !== undefined && (
          <div className="shrink-0 rounded-lg bg-muted p-2 text-slate-600">{createElement(Icon, { size: 18 })}</div>
        )}
      </CardBody>
    </Card>
  );
}
