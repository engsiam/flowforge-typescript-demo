import type {
  Activity as DbActivity,
  Comment as DbComment,
  Prisma,
  PrismaClient,
  Project as DbProject,
  Task as DbTask,
  User as DbUser,
} from "@prisma/client";
import {
  PROJECT_STATUS_FROM_DB,
  PROJECT_STATUS_TO_DB,
  TASK_PRIORITY_FROM_DB,
  TASK_PRIORITY_TO_DB,
  TASK_STATUS_FROM_DB,
  TASK_STATUS_TO_DB,
} from "./enum-maps";
import type { CreateProjectInput, CreateTaskInput, UpdateProjectInput, UpdateTaskInput } from "./schemas";
import { ACTOR_ID, seedUsers } from "./seed-data";
import type { Repository } from "./store";
import type { ActivityAction, ActivityEntry, AuthUser, Project, Task, TaskComment, User } from "./types";

/**
 * PostgreSQL repository (Prisma) — used in production (Neon) whenever
 * DATABASE_URL is set. The Prisma client is imported lazily on first use
 * so the in-memory fallback and the unit tests never need a generated
 * client or a database connection.
 */

type Db = PrismaClient | Prisma.TransactionClient;

const globalPrisma = globalThis as typeof globalThis & { __flowforgePrisma?: PrismaClient };

async function getClient(): Promise<PrismaClient> {
  if (!globalPrisma.__flowforgePrisma) {
    const { PrismaClient } = await import("@prisma/client");
    globalPrisma.__flowforgePrisma = new PrismaClient();
  }
  return globalPrisma.__flowforgePrisma;
}

// --- row mapping: database rows -> shared domain types (API contract) ---

function toUser(row: DbUser): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role === "ADMIN" ? "admin" : "member",
    avatarColor: row.avatarColor,
  };
}

function toProject(row: DbProject): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    status: PROJECT_STATUS_FROM_DB[row.status],
    color: row.color,
    ownerId: row.ownerId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toTask(row: DbTask): Task {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    description: row.description,
    status: TASK_STATUS_FROM_DB[row.status],
    priority: TASK_PRIORITY_FROM_DB[row.priority],
    assigneeId: row.assigneeId,
    dueDate: row.dueDate ? row.dueDate.toISOString().slice(0, 10) : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toActivity(row: DbActivity): ActivityEntry {
  return {
    id: row.id,
    action: row.action as ActivityAction,
    message: row.message,
    actorId: row.actorId,
    projectId: row.projectId,
    taskId: row.taskId,
    createdAt: row.createdAt.toISOString(),
  };
}

function toComment(row: DbComment): TaskComment {
  return {
    id: row.id,
    taskId: row.taskId,
    authorId: row.authorId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

function parseDueDate(dueDate: string | null): Date | null {
  return dueDate ? new Date(`${dueDate}T00:00:00.000Z`) : null;
}

export class PrismaRepository implements Repository {
  private actorReady: Promise<void> | null = null;

  /** The demo acts as Shohrab; make sure that user row exists for FKs. */
  private ensureActor(db: Db): Promise<void> {
    if (!this.actorReady) {
      const actor = seedUsers().find((user) => user.id === ACTOR_ID);
      this.actorReady = db.user
        .upsert({
          where: { id: ACTOR_ID },
          update: {},
          create: {
            id: ACTOR_ID,
            name: actor?.name ?? "Shohrab Hossain",
            email: actor?.email ?? "shohrab.hossain36@gmail.com",
            role: "ADMIN",
            avatarColor: actor?.avatarColor ?? "#14b8a6",
          },
        })
        .then(() => undefined)
        .catch((error: unknown) => {
          this.actorReady = null;
          throw error;
        });
    }
    return this.actorReady;
  }

  private async log(
    db: Db,
    action: ActivityAction,
    message: string,
    projectId: string | null,
    taskId: string | null,
  ): Promise<void> {
    await db.activity.create({
      data: { action, message, actorId: ACTOR_ID, projectId, taskId },
    });
  }

  async listUsers(): Promise<User[]> {
    const db = await getClient();
    const rows = await db.user.findMany({ orderBy: { createdAt: "asc" } });
    return rows.map(toUser);
  }

  async findUserByEmail(email: string): Promise<AuthUser | undefined> {
    const db = await getClient();
    const row = await db.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    return row ? { ...toUser(row), passwordHash: row.passwordHash } : undefined;
  }

  async listProjects(): Promise<Project[]> {
    const db = await getClient();
    const rows = await db.project.findMany({ orderBy: { updatedAt: "desc" } });
    return rows.map(toProject);
  }

  async getProject(id: string): Promise<Project | undefined> {
    const db = await getClient();
    const row = await db.project.findUnique({ where: { id } });
    return row ? toProject(row) : undefined;
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const db = await getClient();
    await this.ensureActor(db);
    const project = await db.$transaction(async (tx) => {
      const row = await tx.project.create({
        data: {
          name: input.name,
          description: input.description,
          status: PROJECT_STATUS_TO_DB[input.status],
          color: input.color,
          ownerId: ACTOR_ID,
        },
      });
      await this.log(tx, "project.created", `Shohrab created project “${row.name}”`, row.id, null);
      return row;
    });
    return toProject(project);
  }

  async updateProject(id: string, input: UpdateProjectInput): Promise<Project | undefined> {
    const db = await getClient();
    const existing = await db.project.findUnique({ where: { id } });
    if (!existing) return undefined;
    await this.ensureActor(db);
    const project = await db.$transaction(async (tx) => {
      const row = await tx.project.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.status !== undefined ? { status: PROJECT_STATUS_TO_DB[input.status] } : {}),
          ...(input.color !== undefined ? { color: input.color } : {}),
        },
      });
      await this.log(tx, "project.updated", `Shohrab updated project “${row.name}”`, row.id, null);
      return row;
    });
    return toProject(project);
  }

  async deleteProject(id: string): Promise<boolean> {
    const db = await getClient();
    const existing = await db.project.findUnique({ where: { id } });
    if (!existing) return false;
    await this.ensureActor(db);
    await db.$transaction(async (tx) => {
      // Tasks cascade-delete with the project (schema onDelete: Cascade).
      await tx.project.delete({ where: { id } });
      await this.log(tx, "project.deleted", `Shohrab deleted project “${existing.name}”`, null, null);
    });
    return true;
  }

  async listTasks(): Promise<Task[]> {
    const db = await getClient();
    const rows = await db.task.findMany({ orderBy: { createdAt: "desc" } });
    return rows.map(toTask);
  }

  async getTask(id: string): Promise<Task | undefined> {
    const db = await getClient();
    const row = await db.task.findUnique({ where: { id } });
    return row ? toTask(row) : undefined;
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const db = await getClient();
    await this.ensureActor(db);
    const task = await db.$transaction(async (tx) => {
      const row = await tx.task.create({
        data: {
          projectId: input.projectId,
          title: input.title,
          description: input.description,
          status: TASK_STATUS_TO_DB[input.status],
          priority: TASK_PRIORITY_TO_DB[input.priority],
          assigneeId: input.assigneeId,
          dueDate: parseDueDate(input.dueDate),
        },
      });
      await this.log(tx, "task.created", `Shohrab created “${row.title}”`, row.projectId, row.id);
      return row;
    });
    return toTask(task);
  }

  async updateTask(id: string, input: UpdateTaskInput): Promise<Task | undefined> {
    const db = await getClient();
    const existing = await db.task.findUnique({ where: { id } });
    if (!existing) return undefined;
    await this.ensureActor(db);
    const previousStatus = TASK_STATUS_FROM_DB[existing.status];
    const task = await db.$transaction(async (tx) => {
      const row = await tx.task.update({
        where: { id },
        data: {
          ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
          ...(input.status !== undefined ? { status: TASK_STATUS_TO_DB[input.status] } : {}),
          ...(input.priority !== undefined ? { priority: TASK_PRIORITY_TO_DB[input.priority] } : {}),
          ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
          ...(input.dueDate !== undefined ? { dueDate: parseDueDate(input.dueDate) } : {}),
        },
      });
      if (input.status && input.status !== previousStatus) {
        const label = input.status.replace("_", " ");
        await this.log(tx, "task.status_changed", `Shohrab moved “${row.title}” to ${label}`, row.projectId, row.id);
      } else {
        await this.log(tx, "task.updated", `Shohrab updated “${row.title}”`, row.projectId, row.id);
      }
      return row;
    });
    return toTask(task);
  }

  async deleteTask(id: string): Promise<boolean> {
    const db = await getClient();
    const existing = await db.task.findUnique({ where: { id } });
    if (!existing) return false;
    await this.ensureActor(db);
    await db.$transaction(async (tx) => {
      await tx.task.delete({ where: { id } });
      await this.log(tx, "task.deleted", `Shohrab deleted “${existing.title}”`, existing.projectId, null);
    });
    return true;
  }

  async listComments(taskId: string): Promise<TaskComment[]> {
    const db = await getClient();
    const rows = await db.comment.findMany({
      where: { taskId },
      orderBy: { createdAt: "asc" },
    });
    return rows.map(toComment);
  }

  async createComment(
    taskId: string,
    authorId: string,
    body: string,
  ): Promise<TaskComment | undefined> {
    const db = await getClient();
    const task = await db.task.findUnique({ where: { id: taskId } });
    if (!task) return undefined;
    await this.ensureActor(db);
    const author = await db.user.findUnique({ where: { id: authorId } });
    const comment = await db.$transaction(async (tx) => {
      const row = await tx.comment.create({ data: { taskId, authorId, body } });
      await this.log(
        tx,
        "task.commented",
        `${author?.name.split(" ")[0] ?? "Someone"} commented on “${task.title}”`,
        task.projectId,
        task.id,
      );
      return row;
    });
    return toComment(comment);
  }

  async listActivity(limit = 50): Promise<ActivityEntry[]> {
    const db = await getClient();
    const rows = await db.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return rows.map(toActivity);
  }
}
