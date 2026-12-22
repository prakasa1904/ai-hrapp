import type { Context } from "hono";
import type { z, ZodTypeAny } from "zod";

import { ValidationError } from "../../domain/errors.js";

async function readJsonBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
}

function parseSchema<S extends ZodTypeAny>(schema: S, value: unknown, label: string): z.infer<S> {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("; ");
    throw new ValidationError(`${label} validation failed: ${issues}`);
  }
  return parsed.data;
}

export async function parseBody<S extends ZodTypeAny>(c: Context, schema: S): Promise<z.infer<S>> {
  return parseSchema(schema, await readJsonBody(c), "Body");
}

export function parseQuery<S extends ZodTypeAny>(c: Context, schema: S): z.infer<S> {
  return parseSchema(schema, c.req.query(), "Query");
}

export function parseParams<S extends ZodTypeAny>(c: Context, schema: S): z.infer<S> {
  return parseSchema(schema, c.req.param(), "Params");
}

export function parseParam<S extends ZodTypeAny>(c: Context, name: string, schema: S): z.infer<S> {
  return parseSchema(schema, c.req.param(name), "Params");
}
