import { z } from "zod";

export const departmentNameSchema = z
  .string()
  .trim()
  .min(2, "Department name must be between 2 and 60 characters")
  .max(60, "Department name must be between 2 and 60 characters");

export const departmentDescriptionSchema = z
  .string()
  .trim()
  .max(300, "Department description must be at most 300 characters")
  .nullish();

export const createDepartmentSchema = z.object({
  name: departmentNameSchema,
  description: departmentDescriptionSchema.default(null),
});

export const updateDepartmentSchema = z
  .object({
    name: departmentNameSchema.optional(),
    description: departmentDescriptionSchema.optional(),
  })
  .refine((input) => input.name !== undefined || input.description !== undefined, {
    message: "At least one field is required",
  });

export const departmentResponseSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  employeeCount: z.number().int().nonnegative(),
  createdAt: z.string(),
});

export const listDepartmentsResponseSchema = z.object({
  items: z.array(departmentResponseSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});

export const listDepartmentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;
export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;
export type DepartmentResponse = z.infer<typeof departmentResponseSchema>;
export type ListDepartmentsQuery = z.infer<typeof listDepartmentsQuerySchema>;
