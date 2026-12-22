import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';

import { TriangleAlert } from 'lucide-react';

export function NotFoundPage(): ReactNode {
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <TriangleAlert aria-hidden="true" className="h-12 w-12 text-danger" />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">404 — Page not found</h1>
        <p className="text-sm text-muted-foreground">The page you are looking for does not exist.</p>
      </div>
      <Link
        className="inline-flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2.5 font-medium text-sm text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        to="/"
      >
        Back to Dashboard
      </Link>
    </div>
  );
}
