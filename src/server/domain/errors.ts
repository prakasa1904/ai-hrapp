export type DomainErrorCode = "not_found" | "conflict" | "validation_error" | "invalid_state";

export class DomainError extends Error {
  readonly code: DomainErrorCode;
  readonly httpStatus: number;

  constructor(code: DomainErrorCode, httpStatus: number, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string) {
    super("not_found", 404, message);
    this.name = "NotFoundError";
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super("conflict", 409, message);
    this.name = "ConflictError";
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super("validation_error", 422, message);
    this.name = "ValidationError";
  }
}

export class InvalidStateError extends DomainError {
  constructor(message: string) {
    super("invalid_state", 409, message);
    this.name = "InvalidStateError";
  }
}

export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}
