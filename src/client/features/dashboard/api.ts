import {
  dashboardResponseSchema,
  type DashboardResponse,
} from '../../../shared/contracts/dashboard.contract';
import { request } from '../../shared/lib/http';

export const dashboardApi = {
  getDashboard: (): Promise<DashboardResponse> => request('/dashboard', dashboardResponseSchema),
};
