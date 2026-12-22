import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { buildQueryString, request } from './http';

const schema = z.object({ ok: z.boolean() });

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
    ...init,
  });
}

describe('buildQueryString', () => {
  it('returns an empty string when no query values are defined', () => {
    expect(buildQueryString({})).toBe('');
  });

  it('stringifies defined values and skips undefined ones', () => {
    expect(buildQueryString({ page: 1, pageSize: 20, search: 'ana', status: undefined })).toBe('?page=1&pageSize=20&search=ana');
  });

  it('URL-encodes special characters', () => {
    expect(buildQueryString({ search: 'a & b?' })).toBe('?search=a+%26+b%3F');
  });
});

describe('request', () => {
  it('parses and returns schema-validated JSON', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ ok: true })));

    const result = await request('/health', schema);

    expect(result).toEqual({ ok: true });
    expect(fetch).toHaveBeenCalledWith('/api/health', {
      headers: { accept: 'application/json' },
    });
  });

  it('throws an ApiError with the server error payload', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({ error: { code: 'not_found', message: 'Employee not found' } }, { status: 404 }),
      ),
    );

    await expect(request('/health', schema)).rejects.toMatchObject({
      status: 404,
      code: 'not_found',
      message: 'Employee not found',
    });
  });

  it('falls back when the error body is not the server error shape', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ oops: 1 }, { status: 500 })));

    await expect(request('/health', schema)).rejects.toMatchObject({
      status: 500,
      code: 'unknown_error',
    });
  });

  it('throws a network ApiError when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('fetch failed')));

    await expect(request('/health', schema)).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
    });
  });

  it('returns undefined on 204 responses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));

    await expect(request('/health', schema)).resolves.toBeUndefined();
  });
});
