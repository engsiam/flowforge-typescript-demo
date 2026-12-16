import { PrismaRepository } from "./prisma-repo";
import type { CreateProjectInput, CreateTaskInput, UpdateProjectInput, UpdateTaskInput } from "./schemas";
import { ACTOR_ID, seedActivityEntries, seedAuthUsers, seedComments, seedProjects, seedTasks } from "./seed-data";
import type { ActivityAction, ActivityEntry, AuthUser, Project, Task, TaskComment, User } from "./types";

/**
 * Repository layer.
 *
 * Two implementations of the same async interface:
 *  - PrismaRepository (src/lib/prisma-repo.ts) — PostgreSQL via Prisma.
 *    Selected automatically when DATABASE_URL is set. This is what runs
 *    in production (Neon on Vercel), so data really persists.
 *  - InMemoryRepository (below) — seeded in-memory fallback so local
 *    development and the unit tests run with zero database setup.
 *
 * API routes only ever see this interface, so behaviour (status codes,
 * response shapes, activity logging) is identical either way.
 */
export interface Repository {
  listUsers(): Promise<User[]>;
  /** Auth lookup by email (case-insensitive); includes password hash. */
  findUserByEmail(email: string): Promise<AuthUser | undefined>;
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | undefined>;
  createProject(input: CreateProjectInput): Promise<Project>;
  updateProject(id: string, input: UpdateProjectInput): Promise<Project | undefined>;
  deleteProject(id: string): Promise<boolean>;
  listTasks(): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTask(id: string, input: UpdateTaskInput): Promise<Task | undefined>;
  deleteTask(id: string): Promise<boolean>;
  /** Comments on one task, oldest first (thread order). */
  listComments(taskId: string): Promise<TaskComment[]>;
  /** Add a comment; undefined when the task does not exist. */
  createComment(taskId: string, authorId: string, body: string): Promise<TaskComment | undefined>;
  listActivity(limit?: number): Promise<ActivityEntry[]>;
}

export type RepositoryKind = "prisma" | "in-memory";

/** PostgreSQL in production (DATABASE_URL set); in-memory locally/tests. */
export function selectRepositoryKind(
  env: Record<string, string | undefined> = process.env,
): RepositoryKind {
  return env.DATABASE_URL && env.DATABASE_URL.trim().length > 0 ? "prisma" : "in-memory";
}

let sequence = 1000;
function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${sequence.toString(36)}${Date.now().toString(36)}`;
}

export class InMemoryRepository implements Repository {
  private users: AuthUser[] = seedAuthUsers();
  private projects: Project[] = seedProjects();
  private tasks: Task[] = seedTasks();
  private activity: ActivityEntry[] = seedActivityEntries();
  private comments: TaskComment[] = seedComments();

  private log(action: ActivityAction, message: string, projectId: string | null, taskId: string | null): void {
    this.activity.unshift({
      id: nextId("act"),
      action,
      message,
      actorId: ACTOR_ID,
      projectId,
      taskId,
      createdAt: new Date().toISOString(),
    });
  }

  async listUsers(): Promise<User[]> {
    // Strip password hashes: listUsers feeds the public API.
    return this.users.map(({ passwordHash: _passwordHash, ...user }) => user);
  }

  async findUserByEmail(email: string): Promise<AuthUser | undefined> {
    const normalized = email.trim().toLowerCase();
    return this.users.find((user) => user.email.toLowerCase() === normalized);
  }

  async listProjects(): Promise<Project[]> {
    return [...this.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async getProject(id: string): Promise<Project | undefined> {
    return this.projects.find((project) => project.id === id);
  }

  async createProject(input: CreateProjectInput): Promise<Project> {
    const now = new Date().toISOString();
    const project: Project = {
      id: nextId("project"),
      name: input.name,
      description: input.description,
      status: input.status,
      color: input.color,
      ownerId: ACTOR_ID,
      createdAt: now,
      updatedAt: now,
    };
    this.projects.unshift(project);
    this.log("project.created", `Shohrab created project “${project.name}”`, project.id, null);
    return project;
  }

  async updateProject(id: string, input: UpdateProjectInput): Promise<Project | undefined> {
    const project = await this.getProject(id);
    if (!project) return undefined;
    Object.assign(project, input, { updatedAt: new Date().toISOString() });
    this.log("project.updated", `Shohrab updated project “${project.name}”`, project.id, null);
    return project;
  }

  async deleteProject(id: string): Promise<boolean> {
    const project = await this.getProject(id);
    if (!project) return false;
    const removedTaskIds = new Set(
      this.tasks.filter((task) => task.projectId === id).map((task) => task.id),
    );
    this.projects = this.projects.filter((item) => item.id !== id);
    this.tasks = this.tasks.filter((task) => task.projectId !== id);
    this.comments = this.comments.filter((comment) => !removedTaskIds.has(comment.taskId));
    this.log("project.deleted", `Shohrab deleted project “${project.name}”`, null, null);
    return true;
  }

  async listTasks(): Promise<Task[]> {
    return [...this.tasks];
  }

  async getTask(id: string): Promise<Task | undefined> {
    return this.tasks.find((task) => task.id === id);
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    const now = new Date().toISOString();
    const task: Task = { id: nextId("task"), ...input, createdAt: now, updatedAt: now };
    this.tasks.unshift(task);
    this.log("task.created", `Shohrab created “${task.title}”`, task.projectId, task.id);
    return task;
  }

  async updateTask(id: string, input: UpdateTaskInput): Promise<Task | undefined> {
    const task = await this.getTask(id);
    if (!task) return undefined;
    const previousStatus = task.status;
    Object.assign(task, input, { updatedAt: new Date().toISOString() });
    if (input.status && input.status !== previousStatus) {
      const label = input.status.replace("_", " ");
      this.log("task.status_changed", `Shohrab moved “${task.title}” to ${label}`, task.projectId, task.id);
    } else {
      this.log("task.updated", `Shohrab updated “${task.title}”`, task.projectId, task.id);
    }
    return task;
  }

  async deleteTask(id: string): Promise<boolean> {
    const task = await this.getTask(id);
    if (!task) return false;
    this.tasks = this.tasks.filter((item) => item.id !== id);
    this.comments = this.comments.filter((comment) => comment.taskId !== id);
    this.log("task.deleted", `Shohrab deleted “${task.title}”`, task.projectId, null);
    return true;
  }

  async listComments(taskId: string): Promise<TaskComment[]> {
    return this.comments
      .filter((comment) => comment.taskId === taskId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async createComment(
    taskId: string,
    authorId: string,
    body: string,
  ): Promise<TaskComment | undefined> {
    const task = await this.getTask(taskId);
    if (!task) return undefined;
    const comment: TaskComment = {
      id: nextId("comment"),
      taskId,
      authorId,
      body,
      createdAt: new Date().toISOString(),
    };
    this.comments.push(comment);
    const author = this.users.find((user) => user.id === authorId);
    this.log(
      "task.commented",
      `${author?.name.split(" ")[0] ?? "Someone"} commented on “${task.title}”`,
      task.projectId,
      task.id,
    );
    return comment;
  }

  async listActivity(limit = 50): Promise<ActivityEntry[]> {
    return this.activity.slice(0, limit);
  }
}

/**
 * Singleton stored on globalThis so Next.js hot-reload / route bundles
 * share one repository instance in development and production.
 */
const globalStore = globalThis as typeof globalThis & { __flowforgeRepo?: Repository };

export const repo: Repository =
  globalStore.__flowforgeRepo ??
  (selectRepositoryKind() === "prisma" ? new PrismaRepository() : new InMemoryRepository());
globalStore.__flowforgeRepo = repo;
