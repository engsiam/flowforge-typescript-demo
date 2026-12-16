import type {
  ActivityAction,
  ActivityEntry,
  Project,
  Task,
  User,
} from "./types";
import type { CreateProjectInput, CreateTaskInput, UpdateProjectInput, UpdateTaskInput } from "./schemas";

/**
 * Repository layer.
 *
 * The live demo runs on a seeded in-memory repository so it works with
 * zero database setup. The interface below is exactly what a Prisma-backed
 * implementation would satisfy — see prisma/schema.prisma and the README
 * section "Enabling PostgreSQL" for the production swap.
 */
export interface Repository {
  listUsers(): User[];
  listProjects(): Project[];
  getProject(id: string): Project | undefined;
  createProject(input: CreateProjectInput): Project;
  updateProject(id: string, input: UpdateProjectInput): Project | undefined;
  deleteProject(id: string): boolean;
  listTasks(): Task[];
  getTask(id: string): Task | undefined;
  createTask(input: CreateTaskInput): Task;
  updateTask(id: string, input: UpdateTaskInput): Task | undefined;
  deleteTask(id: string): boolean;
  listActivity(limit?: number): ActivityEntry[];
}

const ACTOR_ID = "user-shohrab";

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

let sequence = 1000;
function nextId(prefix: string): string {
  sequence += 1;
  return `${prefix}-${sequence.toString(36)}${Date.now().toString(36)}`;
}

class InMemoryRepository implements Repository {
  private users: User[] = [
    { id: "user-shohrab", name: "Shohrab Hossain", email: "shohrab.hossain36@gmail.com", role: "admin", avatarColor: "#14b8a6" },
    { id: "user-ayesha", name: "Ayesha Rahman", email: "ayesha@example.com", role: "member", avatarColor: "#8b5cf6" },
    { id: "user-tanvir", name: "Tanvir Ahmed", email: "tanvir@example.com", role: "member", avatarColor: "#f59e0b" },
    { id: "user-maria", name: "Maria Gomez", email: "maria@example.com", role: "member", avatarColor: "#ec4899" },
  ];

  private projects: Project[] = [
    {
      id: "project-website",
      name: "Client Website Redesign",
      description: "Marketing site rebuild with Next.js, new brand system and 95+ Lighthouse scores.",
      status: "active",
      color: "#14b8a6",
      ownerId: ACTOR_ID,
      createdAt: hoursAgo(24 * 21),
      updatedAt: hoursAgo(3),
    },
    {
      id: "project-mobile",
      name: "Mobile App MVP",
      description: "Cross-platform companion app: auth, push notifications and offline sync.",
      status: "active",
      color: "#8b5cf6",
      ownerId: ACTOR_ID,
      createdAt: hoursAgo(24 * 14),
      updatedAt: hoursAgo(9),
    },
    {
      id: "project-billing",
      name: "Billing & Subscriptions",
      description: "Stripe subscriptions, invoices, dunning emails and admin revenue dashboard.",
      status: "active",
      color: "#f59e0b",
      ownerId: ACTOR_ID,
      createdAt: hoursAgo(24 * 9),
      updatedAt: hoursAgo(26),
    },
    {
      id: "project-migration",
      name: "Legacy API Migration",
      description: "Move the v1 REST API to TypeScript with contract tests and zero downtime.",
      status: "on_hold",
      color: "#38bdf8",
      ownerId: ACTOR_ID,
      createdAt: hoursAgo(24 * 30),
      updatedAt: hoursAgo(24 * 4),
    },
  ];

  private tasks: Task[] = [
    this.seedTask("task-1", "project-website", "Design hero section with new brand gradient", "done", "high", "user-ayesha", daysFromNow(-6), 24 * 12),
    this.seedTask("task-2", "project-website", "Build responsive navigation with mega menu", "done", "medium", "user-shohrab", daysFromNow(-3), 24 * 10),
    this.seedTask("task-3", "project-website", "Add contact form with zod validation + email delivery", "in_progress", "high", "user-shohrab", daysFromNow(2), 24 * 6),
    this.seedTask("task-4", "project-website", "SEO pass: metadata, sitemap, structured data", "in_review", "medium", "user-maria", daysFromNow(4), 24 * 5),
    this.seedTask("task-5", "project-website", "Performance audit and image optimisation", "todo", "medium", "user-tanvir", daysFromNow(9), 24 * 2),
    this.seedTask("task-6", "project-mobile", "Set up project scaffold and CI pipeline", "done", "high", "user-tanvir", daysFromNow(-8), 24 * 13),
    this.seedTask("task-7", "project-mobile", "Email + Google sign-in flow", "in_progress", "urgent", "user-shohrab", daysFromNow(1), 24 * 7),
    this.seedTask("task-8", "project-mobile", "Push notification service (FCM + APNs)", "todo", "high", "user-ayesha", daysFromNow(6), 24 * 3),
    this.seedTask("task-9", "project-mobile", "Offline-first data sync with conflict resolution", "todo", "urgent", null, daysFromNow(12), 24 * 1),
    this.seedTask("task-10", "project-billing", "Stripe checkout + customer portal integration", "done", "urgent", "user-shohrab", daysFromNow(-2), 24 * 8),
    this.seedTask("task-11", "project-billing", "Webhook handler: renewals, cancellations, failed payments", "in_progress", "urgent", "user-shohrab", daysFromNow(3), 24 * 4),
    this.seedTask("task-12", "project-billing", "Admin revenue dashboard with MRR chart", "in_review", "medium", "user-maria", daysFromNow(5), 24 * 3),
    this.seedTask("task-13", "project-billing", "Dunning email sequence for failed cards", "todo", "low", null, daysFromNow(14), 20),
    this.seedTask("task-14", "project-migration", "Inventory v1 endpoints and write contract tests", "done", "medium", "user-tanvir", daysFromNow(-15), 24 * 20),
    this.seedTask("task-15", "project-migration", "Port users module to TypeScript + Prisma", "todo", "high", "user-shohrab", daysFromNow(-1), 24 * 6),
    this.seedTask("task-16", "project-website", "Accessibility check: keyboard nav and contrast", "todo", "low", "user-ayesha", daysFromNow(7), 10),
  ];

  private activity: ActivityEntry[] = [
    this.seedActivity("act-1", "task.status_changed", "Shohrab moved “Stripe checkout + customer portal integration” to Done", "project-billing", "task-10", 5),
    this.seedActivity("act-2", "task.created", "Shohrab created “Webhook handler: renewals, cancellations, failed payments”", "project-billing", "task-11", 28),
    this.seedActivity("act-3", "task.status_changed", "Maria moved “SEO pass: metadata, sitemap, structured data” to In Review", "project-website", "task-4", 52),
    this.seedActivity("act-4", "project.created", "Shohrab created project “Billing & Subscriptions”", "project-billing", null, 24 * 9),
    this.seedActivity("act-5", "task.created", "Ayesha created “Push notification service (FCM + APNs)”", "project-mobile", "task-8", 24 * 3),
  ];

  private seedTask(
    id: string,
    projectId: string,
    title: string,
    status: Task["status"],
    priority: Task["priority"],
    assigneeId: string | null,
    dueDate: string | null,
    createdHoursAgo: number,
  ): Task {
    return {
      id,
      projectId,
      title,
      description: "",
      status,
      priority,
      assigneeId,
      dueDate,
      createdAt: hoursAgo(createdHoursAgo),
      updatedAt: hoursAgo(Math.max(1, createdHoursAgo - 2)),
    };
  }

  private seedActivity(
    id: string,
    action: ActivityAction,
    message: string,
    projectId: string | null,
    taskId: string | null,
    createdHoursAgo: number,
  ): ActivityEntry {
    return { id, action, message, actorId: ACTOR_ID, projectId, taskId, createdAt: hoursAgo(createdHoursAgo) };
  }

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

  listUsers(): User[] {
    return [...this.users];
  }

  listProjects(): Project[] {
    return [...this.projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  getProject(id: string): Project | undefined {
    return this.projects.find((project) => project.id === id);
  }

  createProject(input: CreateProjectInput): Project {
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

  updateProject(id: string, input: UpdateProjectInput): Project | undefined {
    const project = this.getProject(id);
    if (!project) return undefined;
    Object.assign(project, input, { updatedAt: new Date().toISOString() });
    this.log("project.updated", `Shohrab updated project “${project.name}”`, project.id, null);
    return project;
  }

  deleteProject(id: string): boolean {
    const project = this.getProject(id);
    if (!project) return false;
    this.projects = this.projects.filter((item) => item.id !== id);
    this.tasks = this.tasks.filter((task) => task.projectId !== id);
    this.log("project.deleted", `Shohrab deleted project “${project.name}”`, null, null);
    return true;
  }

  listTasks(): Task[] {
    return [...this.tasks];
  }

  getTask(id: string): Task | undefined {
    return this.tasks.find((task) => task.id === id);
  }

  createTask(input: CreateTaskInput): Task {
    const now = new Date().toISOString();
    const task: Task = { id: nextId("task"), ...input, createdAt: now, updatedAt: now };
    this.tasks.unshift(task);
    this.log("task.created", `Shohrab created “${task.title}”`, task.projectId, task.id);
    return task;
  }

  updateTask(id: string, input: UpdateTaskInput): Task | undefined {
    const task = this.getTask(id);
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

  deleteTask(id: string): boolean {
    const task = this.getTask(id);
    if (!task) return false;
    this.tasks = this.tasks.filter((item) => item.id !== id);
    this.log("task.deleted", `Shohrab deleted “${task.title}”`, task.projectId, null);
    return true;
  }

  listActivity(limit = 50): ActivityEntry[] {
    return this.activity.slice(0, limit);
  }
}

/**
 * Singleton stored on globalThis so Next.js hot-reload / route bundles
 * share one repository instance in development and production.
 */
const globalStore = globalThis as typeof globalThis & { __flowforgeRepo?: Repository };

export const repo: Repository = globalStore.__flowforgeRepo ?? new InMemoryRepository();
globalStore.__flowforgeRepo = repo;
