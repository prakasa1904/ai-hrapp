import { ValidationError } from "./errors.js";

export const DEPARTMENT_NAME_MIN_LENGTH = 2;
export const DEPARTMENT_NAME_MAX_LENGTH = 60;
export const DEPARTMENT_DESCRIPTION_MAX_LENGTH = 300;

export interface Department {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
}

export function validateDepartmentName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length < DEPARTMENT_NAME_MIN_LENGTH || trimmed.length > DEPARTMENT_NAME_MAX_LENGTH) {
    throw new ValidationError(
      `Department name must be between ${DEPARTMENT_NAME_MIN_LENGTH} and ${DEPARTMENT_NAME_MAX_LENGTH} characters`,
    );
  }
  return trimmed;
}

export function validateDepartmentDescription(description: string | null | undefined): string | null {
  if (description === undefined || description === null) {
    return null;
  }
  const trimmed = description.trim();
  if (trimmed.length > DEPARTMENT_DESCRIPTION_MAX_LENGTH) {
    throw new ValidationError(
      `Department description must be at most ${DEPARTMENT_DESCRIPTION_MAX_LENGTH} characters`,
    );
  }
  return trimmed;
}
