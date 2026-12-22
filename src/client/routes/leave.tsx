import { createFileRoute } from '@tanstack/react-router';

import { listLeaveRequestsQuerySchema } from '../../shared/contracts/leave-request.contract';

import { LeavePage } from '../features/leave/page';

export const Route = createFileRoute('/leave')({
  component: LeavePage,
  validateSearch: listLeaveRequestsQuerySchema,
});
