import { describe, expect, it } from "vitest";
import {
  createProjectSchema,
  createTaskSchema,
  taskQuerySchema,
  updateTaskSchema,
} from "@/lib/schemas";

describe("createProjectSchema", () => {
  it("accepts a valid project and applies defaults", () => {
    const parsed = createProjectSchema.parse({ name: "New Website" });
    expect(parsed).toMatchObject({ name: "New Website", status: "active", color: "#14b8a6", description: "" });
  });

  it("rejects short names and invalid colors", () => {
    expect(createProjectSchema.safeParse({ name: "x" }).success).toBe(false);
    expect(createProjectSchema.safeParse({ name: "Valid Name", color: "teal" }).success).toBe(false);
  });
});

describe("createTaskSchema", () => {
  it("accepts a valid task with defaults", () => {
    const parsed = createTaskSchema.parse({ projectId: "p1", title: "Ship the API" });
    expect(parsed).toMatchObject({ status: "todo", priority: "medium", assigneeId: null, dueDate: null });
  });

  it("rejects invalid status, priority and due date formats", () => {
    expect(createTaskSchema.safeParse({ projectId: "p1", title: "Ok title", status: "doing" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ projectId: "p1", title: "Ok title", priority: "critical" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ projectId: "p1", title: "Ok title", dueDate: "16/12/2026" }).success).toBe(false);
  });

  it("requires projectId and a meaningful title", () => {
    expect(createTaskSchema.safeParse({ title: "No project" }).success).toBe(false);
    expect(createTaskSchema.safeParse({ projectId: "p1", title: "x" }).success).toBe(false);
  });
});

describe("updateTaskSchema", () => {
  it("accepts a partial status move from the kanban board", () => {
    expect(updateTaskSchema.parse({ status: "in_progress" })).toEqual({ status: "in_progress" });
  });

  it("rejects an empty update", () => {
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
  });
});

describe("taskQuerySchema", () => {
  it("applies sort defaults", () => {
    expect(taskQuerySchema.parse({})).toMatchObject({ sortBy: "createdAt", sortDir: "desc" });
  });

  it("rejects unknown filter values", () => {
    expect(taskQuerySchema.safeParse({ status: "blocked" }).success).toBe(false);
    expect(taskQuerySchema.safeParse({ sortBy: "random" }).success).toBe(false);
  });
});
