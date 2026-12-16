"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, timeAgo } from "@/lib/client";
import { STATUS_LABELS } from "@/lib/logic";
import type { DashboardStats, TaskStatus } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { EmptyState, LoadingGrid, ProgressBar, useToast } from "@/components/ui";

const STATUS_COLORS: Record<TaskStatus, string> = {
  todo: "#94a3b8",
  in_progress: "#38bdf8",
  in_review: "#a78bfa",
  done: "#34d399",
};

function Donut({ stats }: { stats: DashboardStats }) {
  const total = Math.max(1, stats.totalTasks);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-7">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90" role="img" aria-label="Tasks by status chart">
          <circle cx="80" cy="80" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="16" />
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
                stroke={STATUS_COLORS[status]}
                strokeWidth="16"
                strokeDasharray={`${Math.max(0, length - 2)} ${circumference}`}
                strokeDashoffset={-offset}
                strokeLinecap="round"
              />
            );
            offset += length;
            return segment;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight">{stats.completionRate}%</span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">complete</span>
        </div>
      </div>
      <ul className="w-full flex-1 space-y-2.5">
        {TASK_STATUSES.map((status) => (
          <li key={status} className="flex items-center gap-2.5 text-sm">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
            <span className="flex-1 text-slate-300">{STATUS_LABELS[status]}</span>
            <span className="font-bold">{stats.tasksByStatus[status]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardStats>("/api/stats")
      .then(setStats)
      .catch((err: Error) => {
        setError(err.message);
        toast("error", err.message);
      });
  }, [toast]);

  const cards = stats
    ? [
        { label: "Active projects", value: stats.activeProjects, hint: `${stats.totalProjects} total`, icon: "▤" },
        { label: "Total tasks", value: stats.totalTasks, hint: `${stats.tasksByStatus.done} done`, icon: "✓" },
        { label: "Due this week", value: stats.dueThisWeek, hint: "next 7 days", icon: "◷" },
        { label: "Overdue", value: stats.overdueTasks, hint: stats.overdueTasks ? "needs attention" : "all on track", icon: "!" },
      ]
    : [];

  return (
    <div className="fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">Workspace overview</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Good day, Shohrab <span aria-hidden>👋</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-400">
            Every number below is computed live by the Node.js REST API (
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-accent-300">GET /api/stats</code>
            ) from real project and task data — create or move a task and watch it change.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/projects" className="btn-ghost">
            View projects
          </Link>
          <Link href="/board" className="btn-primary">
            Open board →
          </Link>
        </div>
      </div>

      <div className="mt-7">
        {error ? (
          <EmptyState title="Could not load dashboard" message={error} />
        ) : !stats ? (
          <LoadingGrid />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <article key={card.label} className="card p-5 transition hover:border-accent-400/30">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{card.label}</p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500/25 to-violet2/25 text-sm font-bold text-accent-300">
                      {card.icon}
                    </span>
                  </div>
                  <p className="mt-3 text-4xl font-extrabold tracking-tight">{card.value}</p>
                  <p className="mt-1 text-[13px] text-slate-400">{card.hint}</p>
                </article>
              ))}
            </div>

            <div className="mt-4 grid gap-4 lg:grid-cols-5">
              <section className="card p-6 lg:col-span-2" aria-label="Tasks by status">
                <h2 className="text-base font-bold">Tasks by status</h2>
                <p className="mb-5 mt-0.5 text-[13px] text-slate-400">Live distribution across the workspace</p>
                <Donut stats={stats} />
              </section>

              <section className="card p-6 lg:col-span-3" aria-label="Project progress">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-bold">Project progress</h2>
                    <p className="mt-0.5 text-[13px] text-slate-400">Completion per project, from task status</p>
                  </div>
                  <Link href="/projects" className="text-[13px] font-semibold text-accent-300 hover:underline">
                    Manage →
                  </Link>
                </div>
                <ul className="mt-5 space-y-5">
                  {stats.projectProgress.map((project) => (
                    <li key={project.id}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-2 font-medium">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                          <span className="truncate">{project.name}</span>
                        </span>
                        <span className="shrink-0 text-slate-400">
                          {project.doneCount}/{project.taskCount} ·{" "}
                          <span className="font-bold text-slate-100">{project.progress}%</span>
                        </span>
                      </div>
                      <ProgressBar value={project.progress} color={project.color} />
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <section className="card mt-4 p-6" aria-label="Recent activity">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Recent activity</h2>
                <Link href="/activity" className="text-[13px] font-semibold text-accent-300 hover:underline">
                  Full log →
                </Link>
              </div>
              {stats.recentActivity.length === 0 ? (
                <p className="mt-4 text-sm text-slate-400">No activity yet — create a project or task to get started.</p>
              ) : (
                <ul className="mt-4 divide-y divide-white/5">
                  {stats.recentActivity.map((entry) => (
                    <li key={entry.id} className="flex items-start gap-3 py-3 text-sm">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-400" />
                      <span className="flex-1 text-slate-300">{entry.message}</span>
                      <span className="shrink-0 text-xs text-slate-500">{timeAgo(entry.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
