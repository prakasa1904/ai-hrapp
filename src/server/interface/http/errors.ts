import type { Context } from "hono";

import { isDomainError } from "../../domain/errors.js";
import type { ErrorResponse } from "../../../shared/contracts/health.js";

export function errorToBody(error: unknown): { body: ErrorResponse; status: number } {
  if (isDomainError(error)) {
    return { body: { error: { code: error.code, message: error.message } }, status: error.httpStatus };
  }
  if (error instanceof Error) {
    return { body: { error: { code: "internal_error", message: "Internal server error" } }, status: 500 };
  }
  return { body: { error: { code: "unknown_error", message: String(error) } }, status: 500 };
}

export function onErrorHandler(error: unknown, _c: Context): Response {
  console.error(error);
  const { body, status } = errorToBody(error);
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function notFoundBody(): ErrorResponse {
  return { error: { code: "not_found", message: "Resource not found" } };
}
