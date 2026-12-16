import { z } from "zod";
import { PROJECT_STATUSES, TASK_PRIORITIES, TASK_STATUSES } from "./types";

/**
 * Zod schemas are the single source of truth for request validation.
 * The API validates with them server-side; the client reuses the inferred
 * input types, so forms and endpoints always agree.
 */

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Due date must be a valid date (yyyy-mm-dd)");

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, "Project name must be at least 2 characters").max(80),
  description: z.string().trim().max(500).default(""),
  status: z.enum(PROJECT_STATUSES).default("active"),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a hex value like #14b8a6")
    .default("#14b8a6"),
});
export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = createProjectSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "Provide at least one field to update" },
);
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export const createTaskSchema = z.object({
  projectId: z.string().min(1, "Project is required"),
  title: z.string().trim().min(2, "Task title must be at least 2 characters").max(140),
  description: z.string().trim().max(1000).default(""),
  status: z.enum(TASK_STATUSES).default("todo"),
  priority: z.enum(TASK_PRIORITIES).default("medium"),
  assigneeId: z.string().min(1).nullable().default(null),
  dueDate: isoDate.nullable().default(null),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = createTaskSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  { message: "Provide at least one field to update" },
);
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const taskQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  projectId: z.string().optional(),
  assigneeId: z.string().optional(),
  sortBy: z.enum(["createdAt", "dueDate", "priority", "title"]).default("createdAt"),
  sortDir: z.enum(["asc", "desc"]).default("desc"),
});
export type TaskQuery = z.infer<typeof taskQuerySchema>;

export const createCommentSchema = z.object({
  body: z.string().trim().min(1, "Comment cannot be empty").max(1000),
});
export type CreateCommentInput = z.infer<typeof createCommentSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

/** Flatten a ZodError into the API's uniform issue list. */
export function zodIssues(error: z.ZodError): Array<{ path: string; message: string }> {
  return error.issues.map((issue) => ({
    path: issue.path.join(".") || "(root)",
    message: issue.message,
  }));
}
