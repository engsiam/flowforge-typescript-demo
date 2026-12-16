/**
 * Shared domain types for FlowForge.
 * These types are imported by BOTH the React client and the Node.js
 * REST API route handlers, so the contract can never drift.
 */

export const TASK_STATUSES = ["todo", "in_progress", "in_review", "done"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const PROJECT_STATUSES = ["active", "on_hold", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  avatarColor: string;
}

/**
 * A user plus their stored password hash. Server-only: the hash must
 * never be serialised into an API response, so routes map back to
 * the public User shape before replying.
 */
export interface AuthUser extends User {
  passwordHash: string | null;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: ProjectStatus;
  color: string;
  ownerId: string;
  createdAt: string; // ISO 8601
  updatedAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeId: string | null;
  dueDate: string | null; // ISO date (yyyy-mm-dd)
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction =
  | "project.created"
  | "project.updated"
  | "project.deleted"
  | "task.created"
  | "task.updated"
  | "task.deleted"
  | "task.status_changed";

export interface ActivityEntry {
  id: string;
  action: ActivityAction;
  message: string;
  actorId: string;
  projectId: string | null;
  taskId: string | null;
  createdAt: string;
}

/** Project enriched with computed task counters (returned by the API). */
export interface ProjectWithStats extends Project {
  taskCount: number;
  doneCount: number;
  progress: number; // 0–100
}

/** Task enriched with joined display fields (returned by the API). */
export interface TaskView extends Task {
  projectName: string;
  projectColor: string;
  assigneeName: string | null;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  totalTasks: number;
  tasksByStatus: Record<TaskStatus, number>;
  tasksByPriority: Record<TaskPriority, number>;
  overdueTasks: number;
  dueThisWeek: number;
  completionRate: number; // 0–100
  recentActivity: ActivityEntry[];
  projectProgress: Array<{
    id: string;
    name: string;
    color: string;
    progress: number;
    taskCount: number;
    doneCount: number;
  }>;
}

export type TaskSortKey = "createdAt" | "dueDate" | "priority" | "title";

export interface TaskFilter {
  search?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  projectId?: string;
  assigneeId?: string;
  sortBy?: TaskSortKey;
  sortDir?: "asc" | "desc";
}

/** Uniform API error envelope. */
export interface ApiError {
  error: {
    code: "VALIDATION_ERROR" | "NOT_FOUND" | "BAD_REQUEST" | "UNAUTHORIZED" | "INTERNAL_ERROR";
    message: string;
    issues?: Array<{ path: string; message: string }>;
  };
}
