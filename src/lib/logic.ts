import type {
  DashboardStats,
  Project,
  ProjectWithStats,
  Task,
  TaskFilter,
  TaskPriority,
  TaskStatus,
} from "./types";
import { TASK_PRIORITIES, TASK_STATUSES } from "./types";

/**
 * Pure business logic — no I/O, fully unit-tested (see tests/logic.test.ts).
 * The API layer and the UI both call these functions.
 */

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  low: 0,
  medium: 1,
  high: 2,
  urgent: 3,
};

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  const search = filter.search?.trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    if (filter.status && task.status !== filter.status) return false;
    if (filter.priority && task.priority !== filter.priority) return false;
    if (filter.projectId && task.projectId !== filter.projectId) return false;
    if (filter.assigneeId && task.assigneeId !== filter.assigneeId) return false;
    if (search) {
      const haystack = `${task.title} ${task.description}`.toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });

  const sortBy = filter.sortBy ?? "createdAt";
  const direction = filter.sortDir === "asc" ? 1 : -1;

  return [...filtered].sort((a, b) => {
    let comparison = 0;
    switch (sortBy) {
      case "title":
        comparison = a.title.localeCompare(b.title);
        break;
      case "priority":
        comparison = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
        break;
      case "dueDate": {
        // Tasks without a due date always sink to the bottom.
        if (a.dueDate === null && b.dueDate === null) comparison = 0;
        else if (a.dueDate === null) return 1;
        else if (b.dueDate === null) return -1;
        else comparison = a.dueDate.localeCompare(b.dueDate);
        break;
      }
      case "createdAt":
      default:
        comparison = a.createdAt.localeCompare(b.createdAt);
        break;
    }
    return comparison * direction;
  });
}

export function projectProgress(tasks: Task[]): { taskCount: number; doneCount: number; progress: number } {
  const taskCount = tasks.length;
  const doneCount = tasks.filter((task) => task.status === "done").length;
  const progress = taskCount === 0 ? 0 : Math.round((doneCount / taskCount) * 100);
  return { taskCount, doneCount, progress };
}

export function withProjectStats(project: Project, allTasks: Task[]): ProjectWithStats {
  const own = allTasks.filter((task) => task.projectId === project.id);
  return { ...project, ...projectProgress(own) };
}

export function isOverdue(task: Task, todayIso: string): boolean {
  return task.dueDate !== null && task.dueDate < todayIso && task.status !== "done";
}

export function computeStats(
  projects: Project[],
  tasks: Task[],
  recentActivity: DashboardStats["recentActivity"],
  today: Date = new Date(),
): DashboardStats {
  const todayIso = today.toISOString().slice(0, 10);
  const weekAhead = new Date(today);
  weekAhead.setDate(weekAhead.getDate() + 7);
  const weekAheadIso = weekAhead.toISOString().slice(0, 10);

  const tasksByStatus = Object.fromEntries(
    TASK_STATUSES.map((status) => [status, 0]),
  ) as Record<TaskStatus, number>;
  const tasksByPriority = Object.fromEntries(
    TASK_PRIORITIES.map((priority) => [priority, 0]),
  ) as Record<TaskPriority, number>;

  let overdueTasks = 0;
  let dueThisWeek = 0;

  for (const task of tasks) {
    tasksByStatus[task.status] += 1;
    tasksByPriority[task.priority] += 1;
    if (isOverdue(task, todayIso)) overdueTasks += 1;
    if (
      task.dueDate !== null &&
      task.dueDate >= todayIso &&
      task.dueDate <= weekAheadIso &&
      task.status !== "done"
    ) {
      dueThisWeek += 1;
    }
  }

  const done = tasksByStatus.done;
  return {
    totalProjects: projects.length,
    activeProjects: projects.filter((project) => project.status === "active").length,
    totalTasks: tasks.length,
    tasksByStatus,
    tasksByPriority,
    overdueTasks,
    dueThisWeek,
    completionRate: tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100),
    recentActivity,
    projectProgress: projects.map((project) => {
      const stats = projectProgress(tasks.filter((task) => task.projectId === project.id));
      return { id: project.id, name: project.name, color: project.color, ...stats };
    }),
  };
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  in_review: "In Review",
  done: "Done",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};
