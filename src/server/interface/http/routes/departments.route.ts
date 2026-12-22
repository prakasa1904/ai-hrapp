import { Hono } from "hono";
import { z } from "zod";

import type { DepartmentUseCase } from "../../../application/department.usecase.js";
import {
  createDepartmentSchema,
  departmentResponseSchema,
  listDepartmentsQuerySchema,
  listDepartmentsResponseSchema,
  updateDepartmentSchema,
} from "../../../../shared/contracts/department.contract.js";
import { parseBody, parseParam, parseQuery } from "../validation.js";

const idParamSchema = z.string().uuid();

export function departmentRoutes(useCase: DepartmentUseCase): Hono {
  const app = new Hono();

  app.get("/", async (c) => {
    const query = parseQuery(c, listDepartmentsQuerySchema);
    const result = await useCase.list(query);
    return c.json(listDepartmentsResponseSchema.parse(result));
  });

  app.post("/", async (c) => {
    const body = await parseBody(c, createDepartmentSchema);
    const department = await useCase.create(body);
    return c.json(departmentResponseSchema.parse(department), 201);
  });

  app.get("/:id", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const department = await useCase.get(id);
    return c.json(departmentResponseSchema.parse(department));
  });

  app.patch("/:id", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const body = await parseBody(c, updateDepartmentSchema);
    const department = await useCase.update(id, body);
    return c.json(departmentResponseSchema.parse(department));
  });

  app.delete("/:id", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    await useCase.delete(id);
    return c.body(null, 204);
  });

  return app;
}
