import { describe, expect, it } from "vitest";
import { InMemoryRepository, selectRepositoryKind } from "@/lib/store";

describe("selectRepositoryKind", () => {
  it("uses PostgreSQL (Prisma) when DATABASE_URL is set", () => {
    expect(selectRepositoryKind({ DATABASE_URL: "postgresql://host/db" })).toBe("prisma");
  });

  it("falls back to in-memory without DATABASE_URL (local dev and tests)", () => {
    expect(selectRepositoryKind({})).toBe("in-memory");
    expect(selectRepositoryKind({ DATABASE_URL: "  " })).toBe("in-memory");
  });
});

describe("InMemoryRepository", () => {
  it("seeds 5 users (incl. demo login), 4 projects, 16 tasks", async () => {
    const repo = new InMemoryRepository();
    expect(await repo.listUsers()).toHaveLength(5);
    expect(await repo.listProjects()).toHaveLength(4);
    expect(await repo.listTasks()).toHaveLength(16);
  });

  it("creates, updates and deletes with an activity trail", async () => {
    const repo = new InMemoryRepository();
    const project = await repo.createProject({
      name: "New Project",
      description: "",
      status: "active",
      color: "#b4f224",
    });
    const task = await repo.createTask({
      projectId: project.id,
      title: "First task",
      description: "",
      status: "todo",
      priority: "medium",
      assigneeId: null,
      dueDate: null,
    });
    const moved = await repo.updateTask(task.id, { status: "done" });
    expect(moved?.status).toBe("done");

    const actions = (await repo.listActivity(3)).map((entry) => entry.action);
    expect(actions).toEqual(["task.status_changed", "task.created", "project.created"]);

    expect(await repo.deleteProject(project.id)).toBe(true);
    expect(await repo.getProject(project.id)).toBeUndefined();
    expect(await repo.getTask(task.id)).toBeUndefined(); // tasks go with the project
    expect(await repo.deleteProject(project.id)).toBe(false);
  });
});
