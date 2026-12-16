import { describe, expect, it } from "vitest";
import { monthGrid, teamWorkload, toCsv, weeklyCompletion } from "@/lib/logic";
import { InMemoryRepository } from "@/lib/store";
import type { Task, User } from "@/lib/types";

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

describe("task comments (in-memory repository)", () => {
  it("seeds a thread and returns it oldest first", async () => {
    const repo = new InMemoryRepository();
    const comments = await repo.listComments("task-3");
    expect(comments).toHaveLength(2);
    expect(comments[0]!.authorId).toBe("user-maria");
    expect(comments[1]!.authorId).toBe("user-shohrab");
  });

  it("creates a comment and logs task.commented activity", async () => {
    const repo = new InMemoryRepository();
    const created = await repo.createComment("task-3", "user-demo", "Looks great.");
    expect(created?.body).toBe("Looks great.");
    expect(await repo.listComments("task-3")).toHaveLength(3);
    const activity = await repo.listActivity(1);
    expect(activity[0]!.action).toBe("task.commented");
    expect(activity[0]!.taskId).toBe("task-3");
  });

  it("returns undefined for a missing task and cascades on delete", async () => {
    const repo = new InMemoryRepository();
    expect(await repo.createComment("nope", "user-demo", "hi")).toBeUndefined();
    await repo.deleteTask("task-3");
    expect(await repo.listComments("task-3")).toHaveLength(0);
  });
});

describe("weeklyCompletion", () => {
  it("counts done tasks per day over the last 7 days", () => {
    const today = new Date("2026-12-16T12:00:00.000Z");
    const tasks = [
      makeTask({ id: "a", status: "done", updatedAt: "2026-12-16T09:00:00.000Z" }),
      makeTask({ id: "b", status: "done", updatedAt: "2026-12-16T10:00:00.000Z" }),
      makeTask({ id: "c", status: "done", updatedAt: "2026-12-11T10:00:00.000Z" }),
      makeTask({ id: "d", status: "todo", updatedAt: "2026-12-16T10:00:00.000Z" }),
      makeTask({ id: "e", status: "done", updatedAt: "2026-12-01T10:00:00.000Z" }),
    ];
    const week = weeklyCompletion(tasks, today);
    expect(week).toHaveLength(7);
    expect(week[6]).toMatchObject({ date: "2026-12-16", completed: 2 });
    expect(week[1]).toMatchObject({ date: "2026-12-11", completed: 1 });
    expect(week.reduce((sum, day) => sum + day.completed, 0)).toBe(3);
  });
});

describe("teamWorkload", () => {
  it("splits open vs done per member, busiest first, skipping idle members", () => {
    const users: User[] = [
      { id: "u1", name: "One", email: "one@example.com", role: "member", avatarColor: "#111111" },
      { id: "u2", name: "Two", email: "two@example.com", role: "member", avatarColor: "#222222" },
      { id: "u3", name: "Idle", email: "idle@example.com", role: "member", avatarColor: "#333333" },
    ];
    const tasks = [
      makeTask({ id: "a", assigneeId: "u1", status: "done" }),
      makeTask({ id: "b", assigneeId: "u1", status: "todo" }),
      makeTask({ id: "c", assigneeId: "u2", status: "in_progress" }),
    ];
    expect(teamWorkload(tasks, users)).toEqual([
      { id: "u1", name: "One", color: "#111111", open: 1, done: 1 },
      { id: "u2", name: "Two", color: "#222222", open: 1, done: 0 },
    ]);
  });
});

describe("toCsv", () => {
  it("escapes commas, quotes and newlines", () => {
    const csv = toCsv(
      ["Title", "Note"],
      [
        ['Fix "login", please', "line one\nline two"],
        ["Plain", null],
      ],
    );
    expect(csv).toBe(
      'Title,Note\r\n"Fix ""login"", please","line one\nline two"\r\nPlain,',
    );
  });
});

describe("monthGrid", () => {
  it("builds a 42-cell Monday-first grid with today marked", () => {
    // December 2026 starts on a Tuesday, so one November day leads.
    const grid = monthGrid(2026, 11, "2026-12-16");
    expect(grid).toHaveLength(42);
    expect(grid[0]).toMatchObject({ date: "2026-11-30", inMonth: false });
    expect(grid[1]).toMatchObject({ date: "2026-12-01", inMonth: true });
    expect(grid.find((day) => day.isToday)?.date).toBe("2026-12-16");
    expect(grid.filter((day) => day.inMonth)).toHaveLength(31);
  });
});
