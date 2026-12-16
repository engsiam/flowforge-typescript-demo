import type {
  DashboardStats,
  Project,
  ProjectWithStats,
  Task,
  TaskFilter,
  TaskPriority,
  TaskStatus,
  User,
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
  users: User[] = [],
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
    weeklyCompletion: weeklyCompletion(tasks, today),
    teamWorkload: teamWorkload(tasks, users),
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


/**
 * Tasks completed on each of the last 7 days (oldest first), for the
 * dashboard bar chart. A task counts on the day it was last updated
 * while in Done — the closest honest signal without a status history.
 */
export function weeklyCompletion(
  tasks: Task[],
  today: Date = new Date(),
): DashboardStats["weeklyCompletion"] {
  const days: DashboardStats["weeklyCompletion"] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today);
    date.setDate(date.getDate() - offset);
    const iso = date.toISOString().slice(0, 10);
    days.push({
      date: iso,
      label: date.toLocaleDateString("en-GB", { weekday: "short" }),
      completed: tasks.filter(
        (task) => task.status === "done" && task.updatedAt.slice(0, 10) === iso,
      ).length,
    });
  }
  return days;
}

/** Open vs done tasks per member (busiest first), for workload bars. */
export function teamWorkload(
  tasks: Task[],
  users: User[],
): DashboardStats["teamWorkload"] {
  return users
    .map((user) => {
      const own = tasks.filter((task) => task.assigneeId === user.id);
      const done = own.filter((task) => task.status === "done").length;
      return {
        id: user.id,
        name: user.name,
        color: user.avatarColor,
        open: own.length - done,
        done,
      };
    })
    .filter((row) => row.open + row.done > 0)
    .sort((a, b) => b.open + b.done - (a.open + a.done));
}

/* ------------------------------------------------------------------ CSV */

/** Escape one CSV cell (quotes doubled, wrapped when needed). */
export function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(headers: string[], rows: Array<Array<string | number | null>>): string {
  return [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");
}

/* -------------------------------------------------------------- Calendar */

export interface CalendarDay {
  /** ISO date (yyyy-mm-dd). */
  date: string;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
}

/**
 * Six-week month grid (Monday first) for the calendar page. Always 42
 * cells so the layout never jumps between months.
 */
export function monthGrid(year: number, monthIndex: number, todayIso: string): CalendarDay[] {
  const first = new Date(Date.UTC(year, monthIndex, 1));
  // JS weeks start Sunday; shift so Monday is column 0.
  const lead = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(start.getUTCDate() - lead);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    const iso = date.toISOString().slice(0, 10);
    return {
      date: iso,
      dayOfMonth: date.getUTCDate(),
      inMonth: date.getUTCMonth() === monthIndex,
      isToday: iso === todayIso,
    };
  });
}
