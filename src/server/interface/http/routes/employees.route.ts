import { Hono } from "hono";
import { z } from "zod";

import type { EmployeeUseCase } from "../../../application/employee.usecase.js";
import {
  createEmployeeSchema,
  employeeResponseSchema,
  employeeListItemSchema,
  listEmployeesQuerySchema,
  listEmployeesResponseSchema,
  updateEmployeeSchema,
} from "../../../../shared/contracts/employee.contract.js";
import { parseBody, parseParam, parseQuery } from "../validation.js";

const idParamSchema = z.string().uuid();

export function employeeRoutes(useCase: EmployeeUseCase): Hono {
  const app = new Hono();

  app.get("/", async (c) => {
    const query = parseQuery(c, listEmployeesQuerySchema);
    const page = await useCase.list(query);
    return c.json(listEmployeesResponseSchema.parse(page));
  });

  app.post("/", async (c) => {
    const submitted = await parseBody(c, createEmployeeSchema);
    const employee = await useCase.create({
      ...submitted,
      phone: submitted.phone ?? null,
      managerId: submitted.managerId ?? null,
    });
    const full = await useCase.get(employee.id);
    return c.json(employeeResponseSchema.parse(full), 201);
  });

  app.get("/:id", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const employee = await useCase.get(id);
    return c.json(employeeResponseSchema.parse(employee));
  });

  app.patch("/:id", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const submitted = await parseBody(c, updateEmployeeSchema);
    const updated = await useCase.update(id, submitted);
    const full = await useCase.get(updated.id);
    return c.json(employeeResponseSchema.parse(full));
  });

  app.post("/:id/terminate", async (c) => {
    const id = parseParam(c, "id", idParamSchema);
    const terminated = await useCase.terminate(id);
    return c.json(employeeListItemSchema.parse(terminated));
  });

  return app;
}
