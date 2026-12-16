import type { ActivityAction, ActivityEntry, AuthUser, Project, Task, TaskComment, User } from "./types";

/**
 * Demo seed data — single source of truth shared by:
 *  - the in-memory repository (zero-setup local fallback), and
 *  - prisma/seed.ts (PostgreSQL via Prisma, used in production on Neon).
 * Dates are relative to whenever the seed runs, so the demo always
 * looks current (due dates, overdue items, recent activity).
 */

export const ACTOR_ID = "user-shohrab";

function daysFromNow(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

export function seedUsers(): User[] {
  return [
    { id: "user-shohrab", name: "Shohrab Hossain", email: "shohrab.hossain36@gmail.com", role: "admin", avatarColor: "#14b8a6" },
    { id: "user-ayesha", name: "Ayesha Rahman", email: "ayesha@example.com", role: "member", avatarColor: "#8b5cf6" },
    { id: "user-tanvir", name: "Tanvir Ahmed", email: "tanvir@example.com", role: "member", avatarColor: "#f59e0b" },
    { id: "user-maria", name: "Maria Gomez", email: "maria@example.com", role: "member", avatarColor: "#ec4899" },
    // Demo login account (see DEMO_EMAIL in src/lib/auth.ts). Shown
    // pre-filled on the login page for employer review.
    { id: "user-demo", name: "Demo User", email: "demo@flowforge.app", role: "admin", avatarColor: "#b4f224" },
  ];
}

/**
 * Seed users with password hashes, for authentication lookups.
 * Only the demo account can sign in; team members have no password
 * (null hash) and exist for assignment/activity display. The hash
 * below is scrypt("demo1234") — the plain password is public demo
 * material, documented in the README and on the login page.
 */
export function seedAuthUsers(): AuthUser[] {
  return seedUsers().map((user) => ({
    ...user,
    passwordHash:
      user.id === "user-demo"
        ? "scrypt$7e919f31ea3199ffd3413979536b8b4a$ab53a443d71045ba82ec3c29e3324132bebad417c7ac0809cd2d8c2439f67f1306f42f2c6cb626a859342ba621994ebf6d664dbd00c62ec7664a735c4399c611"
        : null,
  }));
}

export function seedProjects(): Project[] {
  return [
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
}

function seedTask(
  id: string,
  projectId: string,
  title: string,
  status: Task["status"],
  priority: Task["priority"],
  assigneeId: string | null,
  dueDate: string | null,
  createdHoursAgo: number,
  // Done tasks pass a recent completion time so the weekly chart lives.
  updatedHoursAgo?: number,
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
    updatedAt: hoursAgo(updatedHoursAgo ?? Math.max(1, createdHoursAgo - 2)),
  };
}

export function seedTasks(): Task[] {
  return [
    seedTask("task-1", "project-website", "Design hero section with new brand gradient", "done", "high", "user-ayesha", daysFromNow(-6), 24 * 12, 50),
    seedTask("task-2", "project-website", "Build responsive navigation with mega menu", "done", "medium", "user-shohrab", daysFromNow(-3), 24 * 10, 26),
    seedTask("task-3", "project-website", "Add contact form with zod validation + email delivery", "in_progress", "high", "user-shohrab", daysFromNow(2), 24 * 6),
    seedTask("task-4", "project-website", "SEO pass: metadata, sitemap, structured data", "in_review", "medium", "user-maria", daysFromNow(4), 24 * 5),
    seedTask("task-5", "project-website", "Performance audit and image optimisation", "todo", "medium", "user-tanvir", daysFromNow(9), 24 * 2),
    seedTask("task-6", "project-mobile", "Set up project scaffold and CI pipeline", "done", "high", "user-tanvir", daysFromNow(-8), 24 * 13, 120),
    seedTask("task-7", "project-mobile", "Email + Google sign-in flow", "in_progress", "urgent", "user-shohrab", daysFromNow(1), 24 * 7),
    seedTask("task-8", "project-mobile", "Push notification service (FCM + APNs)", "todo", "high", "user-ayesha", daysFromNow(6), 24 * 3),
    seedTask("task-9", "project-mobile", "Offline-first data sync with conflict resolution", "todo", "urgent", null, daysFromNow(12), 24 * 1),
    seedTask("task-10", "project-billing", "Stripe checkout + customer portal integration", "done", "urgent", "user-shohrab", daysFromNow(-2), 24 * 8, 5),
    seedTask("task-11", "project-billing", "Webhook handler: renewals, cancellations, failed payments", "in_progress", "urgent", "user-shohrab", daysFromNow(3), 24 * 4),
    seedTask("task-12", "project-billing", "Admin revenue dashboard with MRR chart", "in_review", "medium", "user-maria", daysFromNow(5), 24 * 3),
    seedTask("task-13", "project-billing", "Dunning email sequence for failed cards", "todo", "low", null, daysFromNow(14), 20),
    seedTask("task-14", "project-migration", "Inventory v1 endpoints and write contract tests", "done", "medium", "user-tanvir", daysFromNow(-15), 24 * 20, 144),
    seedTask("task-15", "project-migration", "Port users module to TypeScript + Prisma", "todo", "high", "user-shohrab", daysFromNow(-1), 24 * 6),
    seedTask("task-16", "project-website", "Accessibility check: keyboard nav and contrast", "todo", "low", "user-ayesha", daysFromNow(7), 10),
  ];
}

function seedActivity(
  id: string,
  action: ActivityAction,
  message: string,
  projectId: string | null,
  taskId: string | null,
  createdHoursAgo: number,
): ActivityEntry {
  return { id, action, message, actorId: ACTOR_ID, projectId, taskId, createdAt: hoursAgo(createdHoursAgo) };
}

export function seedActivityEntries(): ActivityEntry[] {
  return [
    seedActivity("act-1", "task.status_changed", "Shohrab moved “Stripe checkout + customer portal integration” to Done", "project-billing", "task-10", 5),
    seedActivity("act-2", "task.created", "Shohrab created “Webhook handler: renewals, cancellations, failed payments”", "project-billing", "task-11", 28),
    seedActivity("act-3", "task.status_changed", "Maria moved “SEO pass: metadata, sitemap, structured data” to In Review", "project-website", "task-4", 52),
    seedActivity("act-4", "project.created", "Shohrab created project “Billing & Subscriptions”", "project-billing", null, 24 * 9),
    seedActivity("act-5", "task.created", "Ayesha created “Push notification service (FCM + APNs)”", "project-mobile", "task-8", 24 * 3),
  ];
}


function seedComment(
  id: string,
  taskId: string,
  authorId: string,
  body: string,
  createdHoursAgo: number,
): TaskComment {
  return { id, taskId, authorId, body, createdAt: hoursAgo(createdHoursAgo) };
}

export function seedComments(): TaskComment[] {
  return [
    seedComment("comment-1", "task-3", "user-maria", "Form design is approved — the two-column layout tested best with the client.", 30),
    seedComment("comment-2", "task-3", "user-shohrab", "Zod schema is in. Wiring the email delivery next, then it is ready for review.", 12),
    seedComment("comment-3", "task-7", "user-ayesha", "Google sign-in works on Android; iOS still needs the redirect URI added.", 20),
    seedComment("comment-4", "task-11", "user-shohrab", "Renewal and cancellation events handled. Failed-payment retry logic is the last piece.", 6),
    seedComment("comment-5", "task-4", "user-maria", "Sitemap submitted. Waiting on the client for final meta descriptions.", 26),
  ];
}
