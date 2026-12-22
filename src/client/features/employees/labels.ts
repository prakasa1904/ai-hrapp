import { z } from 'zod';

import {
  employmentStatusSchema,
  employmentTypeSchema,
} from '../../../shared/contracts/employee.contract';
import type { BadgeTone } from '../../shared/ui/badge';

export type EmployeeStatus = z.infer<typeof employmentStatusSchema>;
export type EmployeeType = z.infer<typeof employmentTypeSchema>;

export const EMPLOYMENT_STATUS_LABELS: Record<EmployeeStatus, string> = {
  active: 'Active',
  on_leave: 'On leave',
  terminated: 'Terminated',
};

export const EMPLOYMENT_STATUS_TONES: Record<EmployeeStatus, BadgeTone> = {
  active: 'emerald',
  on_leave: 'amber',
  terminated: 'rose',
};

export const EMPLOYMENT_TYPE_LABELS: Record<EmployeeType, string> = {
  full_time: 'Full time',
  part_time: 'Part time',
  contract: 'Contract',
  intern: 'Intern',
};
