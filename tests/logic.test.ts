import { describe, expect, it } from "vitest";
import { computeStats, filterTasks, isOverdue, projectProgress } from "@/lib/logic";
import type { Project, Task } from "@/lib/types";

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: "task-x",
    projectId: "project-1",
    title: "Sample task",
    description: "",
    status: "todo",
    priority: "medium",
    assigneeId: null,
    dueDate: null,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

const tasks: Task[] = [
  makeTask({ id: "t1", title: "Build login page", status: "done", priority: "high", assigneeId: "u1", dueDate: "2026-12-10", createdAt: "2026-12-01T00:00:00.000Z" }),
  makeTask({ id: "t2", title: "Fix payment webhook", description: "Stripe retries", status: "in_progress", priority: "urgent", assigneeId: "u2", dueDate: "2026-12-14", createdAt: "2026-12-02T00:00:00.000Z" }),
  makeTask({ id: "t3", title: "Write docs", status: "todo", priority: "low", dueDate: null, createdAt: "2026-12-03T00:00:00.000Z" }),
  makeTask({ id: "t4", title: "Design dashboard", projectId: "project-2", status: "in_review", priority: "medium", assigneeId: "u1", dueDate: "2026-12-20", createdAt: "2026-12-04T00:00:00.000Z" }),
];

describe("filterTasks", () => {
  it("filters by status", () => {
    expect(filterTasks(tasks, { status: "done" }).map((t) => t.id)).toEqual(["t1"]);
  });

  it("filters by priority, project and assignee together", () => {
    expect(filterTasks(tasks, { assigneeId: "u1", projectId: "project-2" }).map((t) => t.id)).toEqual(["t4"]);
    expect(filterTasks(tasks, { priority: "urgent" }).map((t) => t.id)).toEqual(["t2"]);
  });

  it("searches title and description case-insensitively", () => {
    expect(filterTasks(tasks, { search: "STRIPE" }).map((t) => t.id)).toEqual(["t2"]);
    expect(filterTasks(tasks, { search: "login" }).map((t) => t.id)).toEqual(["t1"]);
    expect(filterTasks(tasks, { search: "missing" })).toEqual([]);
  });

  it("sorts by priority descending (urgent first)", () => {
    const sorted = filterTasks(tasks, { sortBy: "priority", sortDir: "desc" });
    expect(sorted.map((t) => t.id)).toEqual(["t2", "t1", "t4", "t3"]);
  });

  it("sorts by due date and sinks tasks without a due date", () => {
    const sorted = filterTasks(tasks, { sortBy: "dueDate", sortDir: "asc" });
    expect(sorted.map((t) => t.id)).toEqual(["t1", "t2", "t4", "t3"]);
  });

  it("does not mutate the input array", () => {
    const copy = [...tasks];
    filterTasks(tasks, { sortBy: "title", sortDir: "asc" });
    expect(tasks).toEqual(copy);
  });
});

describe("projectProgress", () => {
  it("computes counts and rounded progress", () => {
    expect(projectProgress(tasks)).toEqual({ taskCount: 4, doneCount: 1, progress: 25 });
  });

  it("returns 0% for an empty project instead of NaN", () => {
    expect(projectProgress([])).toEqual({ taskCount: 0, doneCount: 0, progress: 0 });
  });
});

describe("isOverdue", () => {
  it("flags past-due open tasks only", () => {
    expect(isOverdue(tasks[1]!, "2026-12-16")).toBe(true);
    expect(isOverdue(tasks[0]!, "2026-12-16")).toBe(false); // done
    expect(isOverdue(tasks[2]!, "2026-12-16")).toBe(false); // no due date
    expect(isOverdue(tasks[3]!, "2026-12-16")).toBe(false); // future
  });
});

describe("computeStats", () => {
  const projects: Project[] = [
    { id: "project-1", name: "Alpha", description: "", status: "active", color: "#14b8a6", ownerId: "u1", createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
    { id: "project-2", name: "Beta", description: "", status: "on_hold", color: "#8b5cf6", ownerId: "u1", createdAt: "2026-12-01T00:00:00.000Z", updatedAt: "2026-12-01T00:00:00.000Z" },
  ];

  it("aggregates status, priority, overdue and completion", () => {
    const stats = computeStats(projects, tasks, [], new Date("2026-12-16T12:00:00Z"));
    expect(stats.totalProjects).toBe(2);
    expect(stats.activeProjects).toBe(1);
    expect(stats.totalTasks).toBe(4);
    expect(stats.tasksByStatus).toEqual({ todo: 1, in_progress: 1, in_review: 1, done: 1 });
    expect(stats.tasksByPriority).toEqual({ low: 1, medium: 1, high: 1, urgent: 1 });
    expect(stats.overdueTasks).toBe(1);
    expect(stats.dueThisWeek).toBe(1);
    expect(stats.completionRate).toBe(25);
    expect(stats.projectProgress[0]).toMatchObject({ id: "project-1", taskCount: 3, doneCount: 1, progress: 33 });
  });

  it("handles empty data without dividing by zero", () => {
    const stats = computeStats([], [], [], new Date("2026-12-16T12:00:00Z"));
    expect(stats.completionRate).toBe(0);
    expect(stats.totalTasks).toBe(0);
  });
});
