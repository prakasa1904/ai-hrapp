import { describe, expect, it } from 'vitest';
import { errorResponseSchema, healthResponseSchema } from './health.js';

describe('healthResponseSchema', () => {
  it('parses the ok payload', () => {
    expect(healthResponseSchema.parse({ status: 'ok' })).toEqual({ status: 'ok' });
  });

  it('rejects other statuses', () => {
    expect(() => healthResponseSchema.parse({ status: 'outage' })).toThrow();
  });
});

describe('errorResponseSchema', () => {
  it('parses the standard error envelope', () => {
    const parsed = errorResponseSchema.parse({ error: { code: 'not_found', message: 'Missing resource' } });
    expect(parsed.error.code).toBe('not_found');
    expect(parsed.error.message).toBe('Missing resource');
  });

  it('rejects payloads without an error object', () => {
    expect(() => errorResponseSchema.parse({ ok: true })).toThrow();
  });
});
