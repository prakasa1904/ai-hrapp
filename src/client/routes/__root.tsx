import { createRootRoute } from '@tanstack/react-router';

import { RootLayout } from '../app/root';
import { NotFoundPage } from '../features/not-found/page';

export const Route = createRootRoute({ component: RootLayout, notFoundComponent: NotFoundPage });
