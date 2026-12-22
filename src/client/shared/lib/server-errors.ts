import { ApiError } from './http';

export function fieldNameFromServerError(error: ApiError): string | undefined {
  if (error.status === 422 || error.status === 409) {
    const match = /^Body validation failed: ([a-zA-Z_][a-zA-Z0-9_]*):/.exec(error.message);
    if (match !== null && match[1] !== undefined && match[1] !== '') {
      return match[1];
    }
    if (error.message.includes('email')) {
      return 'email';
    }
    if (error.message.includes('Manager')) {
      return 'managerId';
    }
    if (error.message.includes('Department')) {
      return 'departmentId';
    }
  }
  return undefined;
}
