import { z } from 'zod';

import { errorResponseSchema } from '../../../shared/contracts/health';

export function buildQueryString(query: Readonly<Record<string, string | number | undefined>>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      params.set(key, String(value));
    }
  }
  const string = params.toString();
  return string === '' ? '' : `?${string}`;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

function parseErrorBody(body: unknown): { code: string; message: string } {
  const parsed = errorResponseSchema.safeParse(body);
  return parsed.success ? parsed.data.error : { code: 'unknown_error', message: String(body) };
}

async function fetchJson(response: Response, url: string): Promise<unknown> {
  let body: string;
  try {
    body = await response.text();
  } catch {
    throw new ApiError(response.status, 'bad_response', `Unexpected response from ${url}`);
  }

  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new ApiError(response.status, 'bad_response', `Unexpected response from ${url}`);
  }
}

export async function request<TSchema extends z.ZodTypeAny>(
  path: string,
  schema: TSchema,
  init?: RequestInit,
): Promise<z.infer<TSchema>> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      headers: { accept: 'application/json' },
      ...init,
    });
  } catch {
    throw new ApiError(0, 'network_error', 'Could not reach the API server');
  }

  if (response.status === 204) {
    return undefined as z.infer<TSchema>;
  }

  const body = await fetchJson(response, path);

  if (!response.ok) {
    const { code, message } = parseErrorBody(body);
    throw new ApiError(response.status, code, message);
  }

  return schema.parse(body);
}
