import { Hono } from "hono";
import { z } from "zod";

import type { LeaveRequestUseCase } from "../../../application/leave-request.usecase.js";
import {
  createLeaveRequestSchema,
  leaveRequestResponseSchema,
  listLeaveRequestsQuerySchema,
  listLeaveRequestsResponseSchema,
  rejectLeaveRequestSchema,
} from "../../../../shared/contracts/leave-request.contract.js";
import { parseBody, parseParam, parseQuery } from "../validation.js";

const idParamSchema = z.string().uuid();

export function leaveRequestRoutes(useCase: LeaveRequestUseCase): Hono {
  const app = new Hono();

  app.get("/", async (c) => {
    const query = parseQuery(c, listLeaveRequestsQuerySchema);
    const page = await useCase.list(query);
    return c.json(listLeaveRequestsResponseSchema.parse(page));
  });

  app.post("/", async (c) => {
    const body = await parseBody(c, createLeaveRequestSchema);
    const request = await useCase.create(body);
    const full = await useCase.get(request.id);
    return c.json(leaveRequestResponseSchema.parse(full), 201);
  });

  app.post("/:id/approve", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const request = await useCase.approve(id);
    const full = await useCase.get(request.id);
    return c.json(leaveRequestResponseSchema.parse(full));
  });

  app.post("/:id/reject", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const body = await parseBody(c, rejectLeaveRequestSchema);
    const request = await useCase.reject(id, body.reviewNote ?? null);
    const full = await useCase.get(request.id);
    return c.json(leaveRequestResponseSchema.parse(full));
  });

  app.post("/:id/cancel", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const request = await useCase.cancel(id);
    const full = await useCase.get(request.id);
    return c.json(leaveRequestResponseSchema.parse(full));
  });

  return app;
}
