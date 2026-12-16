import { PrismaClient } from "@prisma/client";
import {
  seedActivityEntries,
  seedComments,
  seedAuthUsers,
  seedProjects,
  seedTasks,
} from "../src/lib/seed-data";
import {
  PROJECT_STATUS_TO_DB,
  TASK_PRIORITY_TO_DB,
  TASK_STATUS_TO_DB,
} from "../src/lib/enum-maps";

/**
 * Idempotent seed: same demo data as the in-memory fallback
 * (5 users incl. demo login, 4 projects, 16 tasks, 5 comments, 5 activity entries).
 * Every row is upserted by its stable id with `update: {}`, so
 * re-running never duplicates rows and never overwrites edits
 * made in the live app.
 *
 * Run with: npm run db:seed   (requires DATABASE_URL)
 */

const prisma = new PrismaClient();

async function main(): Promise<void> {
  // Stagger user createdAt so listUsers ordering matches the seed order.
  const base = Date.now();
  const users = seedAuthUsers();
  for (const [index, user] of users.entries()) {
    const createdAt = new Date(base - (users.length - index) * 60_000);
    await prisma.user.upsert({
      where: { id: user.id },
      // Keep the demo login working on databases seeded before auth
      // existed: backfill its password hash, touch nothing else.
      update: user.passwordHash ? { passwordHash: user.passwordHash } : {},
      create: {
        id: user.id,
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        role: user.role === "admin" ? "ADMIN" : "MEMBER",
        avatarColor: user.avatarColor,
        createdAt,
      },
    });
  }

  for (const project of seedProjects()) {
    await prisma.project.upsert({
      where: { id: project.id },
      update: {},
      create: {
        id: project.id,
        name: project.name,
        description: project.description,
        status: PROJECT_STATUS_TO_DB[project.status],
        color: project.color,
        ownerId: project.ownerId,
        createdAt: new Date(project.createdAt),
        updatedAt: new Date(project.updatedAt),
      },
    });
  }

  for (const task of seedTasks()) {
    await prisma.task.upsert({
      where: { id: task.id },
      update: {},
      create: {
        id: task.id,
        projectId: task.projectId,
        title: task.title,
        description: task.description,
        status: TASK_STATUS_TO_DB[task.status],
        priority: TASK_PRIORITY_TO_DB[task.priority],
        assigneeId: task.assigneeId,
        dueDate: task.dueDate ? new Date(`${task.dueDate}T00:00:00.000Z`) : null,
        createdAt: new Date(task.createdAt),
        updatedAt: new Date(task.updatedAt),
      },
    });
  }

  for (const entry of seedActivityEntries()) {
    await prisma.activity.upsert({
      where: { id: entry.id },
      update: {},
      create: {
        id: entry.id,
        action: entry.action,
        message: entry.message,
        actorId: entry.actorId,
        projectId: entry.projectId,
        taskId: entry.taskId,
        createdAt: new Date(entry.createdAt),
      },
    });
  }

  for (const comment of seedComments()) {
    await prisma.comment.upsert({
      where: { id: comment.id },
      update: {},
      create: {
        id: comment.id,
        taskId: comment.taskId,
        authorId: comment.authorId,
        body: comment.body,
        createdAt: new Date(comment.createdAt),
      },
    });
  }

  const [userCount, projectCount, taskCount, commentCount, activityCount] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.task.count(),
    prisma.comment.count(),
    prisma.activity.count(),
  ]);
  console.log(
    `Seed complete: ${userCount} users, ${projectCount} projects, ${taskCount} tasks, ${commentCount} comments, ${activityCount} activity entries.`,
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
