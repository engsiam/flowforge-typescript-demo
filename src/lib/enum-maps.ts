import type { ProjectStatus, TaskPriority, TaskStatus } from "./types";

/**
 * Domain enums are lowercase ("in_progress"); PostgreSQL enums are
 * uppercase ("IN_PROGRESS"). These maps are the one place that
 * translation lives, shared by the Prisma repository and the seed.
 */

export const PROJECT_STATUS_TO_DB: Record<ProjectStatus, "ACTIVE" | "ON_HOLD" | "COMPLETED"> = {
  active: "ACTIVE",
  on_hold: "ON_HOLD",
  completed: "COMPLETED",
};

export const PROJECT_STATUS_FROM_DB: Record<"ACTIVE" | "ON_HOLD" | "COMPLETED", ProjectStatus> = {
  ACTIVE: "active",
  ON_HOLD: "on_hold",
  COMPLETED: "completed",
};

export const TASK_STATUS_TO_DB: Record<TaskStatus, "TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE"> = {
  todo: "TODO",
  in_progress: "IN_PROGRESS",
  in_review: "IN_REVIEW",
  done: "DONE",
};

export const TASK_STATUS_FROM_DB: Record<"TODO" | "IN_PROGRESS" | "IN_REVIEW" | "DONE", TaskStatus> = {
  TODO: "todo",
  IN_PROGRESS: "in_progress",
  IN_REVIEW: "in_review",
  DONE: "done",
};

export const TASK_PRIORITY_TO_DB: Record<TaskPriority, "LOW" | "MEDIUM" | "HIGH" | "URGENT"> = {
  low: "LOW",
  medium: "MEDIUM",
  high: "HIGH",
  urgent: "URGENT",
};

export const TASK_PRIORITY_FROM_DB: Record<"LOW" | "MEDIUM" | "HIGH" | "URGENT", TaskPriority> = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
};
