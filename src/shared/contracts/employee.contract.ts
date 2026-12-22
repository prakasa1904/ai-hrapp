import { z } from "zod";

export const employmentTypeSchema = z.enum(["full_time", "part_time", "contract", "intern"]);
export const employmentStatusSchema = z.enum(["active", "on_leave", "terminated"]);

export const employeeSortFieldSchema = z.enum(["name", "hireDate", "jobTitle"]);
export const sortOrderSchema = z.enum(["asc", "desc"]);

export const createEmployeeSchema = z.object({
  firstName: z.string().trim().min(1).max(50),
  lastName: z.string().trim().min(1).max(50),
  email: z.email(),
  phone: z.string().max(30).optional().nullable(),
  jobTitle: z.string().trim().min(1).max(100),
  departmentId: z.uuid(),
  managerId: z.uuid().optional().nullable(),
  employmentType: employmentTypeSchema,
  hireDate: z.iso.date(),
  salary: z.number().int().min(0).max(1_000_000_000_000),
});

export const updateEmployeeSchema = createEmployeeSchema
  .extend({ status: employmentStatusSchema.optional() })
  .partial()
  .refine(
  (input) => Object.keys(input).length > 0,
  { message: "At least one field is required" },
);

export const listEmployeesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  departmentId: z.uuid().optional(),
  status: employmentStatusSchema.optional(),
  employmentType: employmentTypeSchema.optional(),
  sort: employeeSortFieldSchema.optional().default("name"),
  order: sortOrderSchema.optional().default("asc"),
});

export const employeeListItemSchema = z.object({
  id: z.uuid(),
  employeeCode: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.email(),
  jobTitle: z.string(),
  departmentId: z.uuid(),
  managerId: z.uuid().nullable(),
  employmentType: employmentTypeSchema,
  status: employmentStatusSchema,
  hireDate: z.iso.date(),
  salary: z.number().int().nonnegative(),
});

export const employeeResponseSchema = employeeListItemSchema.extend({
  phone: z.string().nullable(),
  departmentName: z.string().nullable(),
  managerName: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const listEmployeesResponseSchema = z.object({
  items: z.array(employeeListItemSchema),
  total: z.number().int().nonnegative(),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type EmployeeResponse = z.infer<typeof employeeResponseSchema>;
export type ListEmployeesQuery = z.infer<typeof listEmployeesQuerySchema>;
