"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api, formatDate, timeAgo } from "@/lib/client";
import { STATUS_LABELS } from "@/lib/logic";
import type { DashboardStats, TaskView, User } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import {
  Avatar,
  AvatarStack,
  EmptyState,
  LoadingGrid,
  PageHeader,
  ProgressBar,
  STATUS_DOT,
  useToast,
} from "@/components/ui";
import { IconArrowRight } from "@/components/icons";

function Tile({
  title,
  hint,
  action,
  className = "",
  children,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`card flex flex-col p-4 ${className}`} aria-label={title}>
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-[13px] font-semibold tracking-[-0.02em] text-ink">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-ink-faint">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function TileLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ink-muted transition-colors duration-150 hover:text-accent"
    >
      {children}
      <IconArrowRight className="h-3.5 w-3.5" />
    </Link>
  );
}

function Donut({ stats }: { stats: DashboardStats }) {
  const total = Math.max(1, stats.totalTasks);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="mt-5 flex flex-1 flex-col items-center justify-center gap-6">
      <div className="relative h-36 w-36 shrink-0">
        <svg
          viewBox="0 0 160 160"
          className="h-full w-full -rotate-90"
          role="img"
          aria-label="Tasks by status chart"
        >
          <circle cx="80" cy="80" r={radius} fill="none" stroke="rgb(var(--c-line) / 0.09)" strokeWidth="11" />
          {TASK_STATUSES.map((status) => {
            const value = stats.tasksByStatus[status];
            const length = (value / total) * circumference;
            const segment = (
              <circle
                key={status}
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke={STATUS_DOT[status]}
                strokeWidth="11"
                strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return segment;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
            {stats.completionRate}%
          </span>
          <span className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">
            complete
          </span>
        </div>
      </div>
      <ul className="w-full divide-y divide-line">
        {TASK_STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-2.5 py-2.5 text-[13px]">
            <span
              className="h-[7px] w-[7px] rounded-full"
              style={{ backgroundColor: STATUS_DOT[status] }}
            />
            <span className="flex-1 text-ink-muted">{STATUS_LABELS[status]}</span>
            <span className="font-medium tabular-nums text-ink">
              {stats.tasksByStatus[status]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tasks created per day over the last 14 days, as a lime sparkline. */
function CreatedSparkline({ tasks }: { tasks: TaskView[] }) {
  const days = useMemo(() => {
    const buckets = Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (13 - index));
      return { date, count: 0 };
    });
    for (const task of tasks) {
      const created = new Date(task.createdAt);
      created.setHours(0, 0, 0, 0);
      const bucket = buckets.find((entry) => entry.date.getTime() === created.getTime());
      if (bucket) bucket.count += 1;
    }
    return buckets;
  }, [tasks]);

  const max = Math.max(...days.map((day) => day.count));
  const min = Math.min(...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);

  const width = 320;
  const height = 88;
  const pad = 4;
  const points = days.map((day, index) => {
    const x = pad + (index / (days.length - 1)) * (width - pad * 2);
    const y =
      max === 0
        ? height - pad
        : height - pad - (day.count / max) * (height - pad * 2);
    return { x, y };
  });
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const area = `${pad},${height} ${line} ${width - pad},${height}`;

  return (
    <div className="mt-4 flex flex-1 flex-col justify-end">
      <p className="text-[24px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
        {total}
        <span className="ml-2 text-[13px] font-normal text-ink-faint">created</span>
      </p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 w-full"
        role="img"
        aria-label={`Tasks created per day, last 14 days. Peak ${max} in one day.`}
        preserveAspectRatio="none"
      >
        <polygon points={area} fill="#B4F224" fillOpacity="0.08" />
        <polyline
          points={line}
          fill="none"
          stroke="#B4F224"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums text-ink-faint">
        <span>
          {days[0]!.date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
        </span>
        <span>
          min {min} · max {max} / day
        </span>
        <span>today</span>
      </div>
    </div>
  );
}

/**
 * Weekly completion bar chart — pure CSS bars, no chart library.
 * Bar heights are relative to the busiest day; today is lime, past
 * days are muted so the eye lands on "now".
 */
function WeeklyCompletionChart({ stats }: { stats: DashboardStats }) {
  const max = Math.max(1, ...stats.weeklyCompletion.map((day) => day.completed));
  const total = stats.weeklyCompletion.reduce((sum, day) => sum + day.completed, 0);
  return (
    <div className="mt-4 flex flex-1 flex-col justify-end">
      <p className="text-[13px] text-ink-muted">
        <span className="text-xl font-semibold tabular-nums text-ink">{total}</span>{" "}
        task{total === 1 ? "" : "s"} completed in the last 7 days
      </p>
      <div
        className="mt-4 flex h-32 items-end gap-2 sm:gap-3"
        role="img"
        aria-label={`Tasks completed per day: ${stats.weeklyCompletion
          .map((day) => `${day.label} ${day.completed}`)
          .join(", ")}`}
      >
        {stats.weeklyCompletion.map((day, index) => {
          const isToday = index === stats.weeklyCompletion.length - 1;
          return (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-2">
              <span className="text-xs font-medium tabular-nums text-ink-soft">
                {day.completed}
              </span>
              <div className="flex h-20 w-full max-w-12 items-end self-center rounded-md bg-raise">
                <div
                  className={`w-full rounded-md transition-all duration-500 ${
                    isToday ? "bg-accent" : "bg-ink-faint/60"
                  }`}
                  style={{ height: `${Math.max(6, (day.completed / max) * 100)}%` }}
                />
              </div>
              <span
                className={`text-[11px] ${isToday ? "font-semibold text-ink" : "text-ink-faint"}`}
              >
                {isToday ? "Today" : day.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Team workload: one stacked bar per member — lime share is done,
 * muted share is still open. Sorted busiest first by the API.
 */
function TeamWorkloadChart({ stats }: { stats: DashboardStats }) {
  if (stats.teamWorkload.length === 0) {
    return <p className="mt-4 text-[13px] text-ink-muted">No assigned tasks yet.</p>;
  }
  const max = Math.max(1, ...stats.teamWorkload.map((row) => row.open + row.done));
  return (
    <ul className="mt-4 flex flex-col gap-3.5">
      {stats.teamWorkload.map((row) => {
        const total = row.open + row.done;
        return (
          <li key={row.id}>
            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="flex min-w-0 items-center gap-2">
                <Avatar name={row.name} color={row.color} size={20} />
                <span className="truncate text-ink-soft">{row.name}</span>
              </span>
              <span className="shrink-0 tabular-nums text-ink-faint">
                {row.open} open · {row.done} done
              </span>
            </div>
            <div
              className="flex h-[7px] overflow-hidden rounded-full bg-raise"
              role="img"
              aria-label={`${row.name}: ${row.open} open, ${row.done} done`}
              style={{ width: `${Math.max(18, (total / max) * 100)}%` }}
            >
              <div
                className="h-full bg-accent transition-all duration-500"
                style={{ width: `${total === 0 ? 0 : (row.done / total) * 100}%` }}
              />
              <div className="h-full flex-1 bg-ink-faint/50" />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function DashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [tasks, setTasks] = useState<TaskView[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.get<DashboardStats>("/api/stats"),
      api.get<TaskView[]>("/api/tasks"),
      api.get<User[]>("/api/users"),
    ])
      .then(([statsData, taskList, userList]) => {
        setStats(statsData);
        setTasks(taskList);
        setUsers(userList);
      })
      .catch((err: Error) => {
        setError(err.message);
        toast("error", err.message);
      });
  }, [toast]);

  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const todayIso = new Date().toISOString().slice(0, 10);

  const figures = stats
    ? [
        {
          label: "Active projects",
          value: stats.activeProjects,
          hint: `${stats.totalProjects} in total`,
        },
        {
          label: "Open tasks",
          value: stats.totalTasks - stats.tasksByStatus.done,
          hint: `${stats.tasksByStatus.done} completed`,
        },
        { label: "Due this week", value: stats.dueThisWeek, hint: "Next seven days" },
        {
          label: "Overdue",
          value: stats.overdueTasks,
          hint: stats.overdueTasks ? "Needs attention" : "Nothing overdue",
          alert: stats.overdueTasks > 0,
        },
      ]
    : [];

  const dueSoon = tasks
    .filter((task) => task.status !== "done" && task.dueDate !== null)
    .sort((a, b) => (a.dueDate ?? "").localeCompare(b.dueDate ?? ""))
    .slice(0, 5);

  const team = users.map((user) => ({
    user,
    openCount: tasks.filter((task) => task.assigneeId === user.id && task.status !== "done")
      .length,
  }));

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow={today}
        title="Overview"
        description="Where every project stands today, and what needs attention first."
      >
        <div className="flex gap-2">
          <Link href="/projects" className="btn-ghost">
            Projects
          </Link>
          <Link href="/board" className="btn-primary">
            Open board
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </PageHeader>

      <div className="mt-2">
        {error ? (
          <EmptyState title="Could not load the overview" message={error} />
        ) : !stats ? (
          <LoadingGrid />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-12">
            <Tile
              title="Completion"
              hint={`Across all ${stats.totalProjects} projects`}
              className="col-span-2 lg:col-span-4 lg:row-span-2"
            >
              <Donut stats={stats} />
            </Tile>

            {figures.map((figure) => (
              <section
                key={figure.label}
                className="card p-4 lg:col-span-2"
                aria-label={figure.label}
              >
                <p className="text-xs font-medium text-ink-muted">{figure.label}</p>
                <p
                  className={`mt-2.5 text-[28px] font-semibold leading-none tracking-[-0.03em] tabular-nums ${
                    figure.alert ? "text-danger" : "text-ink"
                  }`}
                >
                  {figure.value}
                </p>
                <p className="mt-2 text-xs text-ink-faint">{figure.hint}</p>
              </section>
            ))}

            <Tile
              title="Task creation"
              hint="Last 14 days"
              className="col-span-2 lg:col-span-4"
            >
              <CreatedSparkline tasks={tasks} />
            </Tile>

            <Tile
              title="Team"
              hint={`${users.length} members`}
              className="col-span-2 lg:col-span-4"
              action={
                <AvatarStack
                  people={users.map((user) => ({ name: user.name, color: user.avatarColor }))}
                />
              }
            >
              <ul className="mt-3 divide-y divide-line">
                {team.map(({ user, openCount }) => (
                  <li key={user.id} className="flex items-center gap-2.5 py-2 text-[13px]">
                    <Avatar name={user.name} color={user.avatarColor} size={24} />
                    <span className="min-w-0 flex-1 truncate text-ink-soft">{user.name}</span>
                    <span className="shrink-0 tabular-nums text-ink-faint">
                      {openCount} open
                    </span>
                  </li>
                ))}
              </ul>
            </Tile>

            <Tile
              title="Project progress"
              hint="Share of tasks completed"
              className="col-span-2 lg:col-span-7"
              action={<TileLink href="/projects">All projects</TileLink>}
            >
              <ul className="divide-y divide-line">
                {stats.projectProgress.map((project) => (
                  <li key={project.id} className="py-3.5">
                    <div className="mb-2 flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
                        <span
                          aria-hidden
                          className="h-[7px] w-[7px] shrink-0 rounded-full"
                          style={{ backgroundColor: project.color }}
                        />
                        <span className="truncate">{project.name}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-ink-faint">
                        {project.doneCount} of {project.taskCount} ·{" "}
                        <span className="font-medium text-ink">{project.progress}%</span>
                      </span>
                    </div>
                    <ProgressBar value={project.progress} />
                  </li>
                ))}
              </ul>
            </Tile>

            <Tile
              title="Due soon"
              hint="Next open deadlines"
              className="col-span-2 lg:col-span-5"
              action={<TileLink href="/tasks">All tasks</TileLink>}
            >
              {dueSoon.length === 0 ? (
                <p className="mt-4 text-[13px] text-ink-muted">
                  No open tasks with a due date.
                </p>
              ) : (
                <ul className="divide-y divide-line">
                  {dueSoon.map((task) => {
                    const overdue = (task.dueDate ?? "") < todayIso;
                    return (
                      <li key={task.id}>
                        <Link
                          href={`/tasks?task=${task.id}`}
                          className="-mx-2 flex items-center gap-2.5 rounded-md px-2 py-2.5 text-[13px] transition-colors duration-150 hover:bg-raise"
                        >
                          <span
                            aria-hidden
                            className="h-[7px] w-[7px] shrink-0 rounded-full"
                            style={{ backgroundColor: STATUS_DOT[task.status] }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-ink-soft">{task.title}</span>
                            <span className="block truncate text-xs text-ink-faint">
                              {task.projectName}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 tabular-nums ${
                              overdue ? "font-medium text-danger" : "text-ink-faint"
                            }`}
                          >
                            {overdue ? "Overdue · " : ""}
                            {formatDate(task.dueDate)}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Tile>

            <Tile
              title="Weekly completion"
              hint="Tasks finished per day"
              className="col-span-2 lg:col-span-7"
            >
              <WeeklyCompletionChart stats={stats} />
            </Tile>

            <Tile
              title="Team workload"
              hint="Open vs done per member"
              className="col-span-2 lg:col-span-5"
            >
              <TeamWorkloadChart stats={stats} />
            </Tile>

            <Tile
              title="Recent activity"
              className="col-span-2 lg:col-span-12"
              action={<TileLink href="/activity">Full log</TileLink>}
            >
              {stats.recentActivity.length === 0 ? (
                <p className="mt-4 text-[13px] text-ink-muted">
                  Nothing yet. Create a project or a task and it will appear here.
                </p>
              ) : (
                <ul className="mt-1 grid gap-x-8 sm:grid-cols-2">
                  {stats.recentActivity.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex items-baseline gap-3 border-b border-line py-2.5 text-[13px] last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
                    >
                      <span className="flex-1 leading-snug text-ink-muted">{entry.message}</span>
                      <span className="shrink-0 text-xs tabular-nums text-ink-faint">
                        {timeAgo(entry.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Tile>
          </div>
        )}
      </div>
    </div>
  );
}
