import { Hono } from "hono";

import type { DashboardUseCase } from "../../../application/dashboard.usecase.js";
import { dashboardResponseSchema } from "../../../../shared/contracts/dashboard.contract.js";

export function dashboardRoute(useCase: DashboardUseCase): Hono {
  const app = new Hono();
  app.get("/", async (c) => {
    const summary = await useCase.getSummary();
    return c.json(dashboardResponseSchema.parse(summary));
  });
  return app;
}
