import { Hono } from "hono";

import { healthResponseSchema } from "../../../../shared/contracts/health.js";

export function healthRoute(): Hono {
  const app = new Hono();
  app.get("/", (c) => c.json(healthResponseSchema.parse({ status: "ok" })));
  return app;
}
