"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { api, formatDate } from "@/lib/client";
import { isOverdue, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/logic";
import type { CreateTaskInput } from "@/lib/schemas";
import type {
  ProjectWithStats,
  TaskPriority,
  TaskSortKey,
  TaskStatus,
  TaskView,
  User,
} from "@/lib/types";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/types";
import { TaskForm } from "@/components/task-form";
import {
  Avatar,
  EmptyState,
  Modal,
  PriorityBadge,
  StatusBadge,
  useToast,
} from "@/components/ui";

function TasksContent() {
  const toast = useToast();
  const searchParams = useSearchParams();
  const initialProjectId = searchParams.get("projectId") ?? "";

  const [tasks, setTasks] = useState<TaskView[] | null>(null);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("");
  const [priority, setPriority] = useState<string>("");
  const [projectId, setProjectId] = useState(initialProjectId);
  const [assigneeId, setAssigneeId] = useState("");
  const [sortBy, setSortBy] = useState<TaskSortKey>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [editing, setEditing] = useState<TaskView | "new" | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const loadTasks = useCallback(async () => {
    const params = new URLSearchParams({ sortBy, sortDir });
    if (search.trim()) params.set("search", search.trim());
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (projectId) params.set("projectId", projectId);
    if (assigneeId) params.set("assigneeId", assigneeId);
    try {
      setTasks(await api.get<TaskView[]>(`/api/tasks?${params.toString()}`));
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed to load tasks");
      setTasks([]);
    }
  }, [search, status, priority, projectId, assigneeId, sortBy, sortDir, toast]);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadTasks(), 220); // debounce search
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  useEffect(() => {
    Promise.all([
      api.get<ProjectWithStats[]>("/api/projects"),
      api.get<User[]>("/api/users"),
    ])
      .then(([projectList, userList]) => {
        setProjects(projectList);
        setUsers(userList);
      })
      .catch((err: Error) => toast("error", err.message));
  }, [toast]);

  async function handleSave(input: CreateTaskInput) {
    setSubmitting(true);
    try {
      if (editing === "new") {
        await api.post<TaskView>("/api/tasks", input);
        toast("success", `Task “${input.title}” created`);
      } else if (editing) {
        await api.patch<TaskView>(`/api/tasks/${editing.id}`, input);
        toast("success", `Task “${input.title}” updated`);
      }
      setEditing(null);
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not save task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(task: TaskView, nextStatus: TaskStatus) {
    try {
      await api.patch<TaskView>(`/api/tasks/${task.id}`, { status: nextStatus });
      toast("success", `“${task.title}” → ${STATUS_LABELS[nextStatus]}`);
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not update status");
    }
  }

  async function handleDelete(task: TaskView) {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;
    try {
      await api.delete(`/api/tasks/${task.id}`);
      toast("success", `Task “${task.title}” deleted`);
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete task");
    }
  }

  const userColor = (id: string | null) =>
    users.find((user) => user.id === id)?.avatarColor ?? "#64748b";

  const hasFilters = Boolean(search || status || priority || projectId || assigneeId);

  return (
    <div className="fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">Workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Tasks</h1>
          <p className="mt-2 text-sm text-slate-400">
            Search, filter and sort run on the server via{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-accent-300">GET /api/tasks</code> query
            parameters, validated by zod.
          </p>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => setEditing("new")}
          disabled={projects.length === 0}
        >
          + New task
        </button>
      </div>

      <section className="card mt-6 p-4" aria-label="Task filters">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="xl:col-span-2">
            <label className="label" htmlFor="task-search">
              Search
            </label>
            <input
              id="task-search"
              className="input"
              placeholder="Search title or description…"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="filter-status">
              Status
            </label>
            <select
              id="filter-status"
              className="input"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {TASK_STATUSES.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filter-priority">
              Priority
            </label>
            <select
              id="filter-priority"
              className="input"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
            >
              <option value="">All priorities</option>
              {TASK_PRIORITIES.map((value: TaskPriority) => (
                <option key={value} value={value}>
                  {PRIORITY_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filter-project">
              Project
            </label>
            <select
              id="filter-project"
              className="input"
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
            >
              <option value="">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="filter-assignee">
              Assignee
            </label>
            <select
              id="filter-assignee"
              className="input"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
            >
              <option value="">Anyone</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sort-by">
              Sort by
            </label>
            <select
              id="sort-by"
              className="input"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as TaskSortKey)}
            >
              <option value="createdAt">Created date</option>
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
              <option value="title">Title</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="sort-dir">
              Direction
            </label>
            <select
              id="sort-dir"
              className="input"
              value={sortDir}
              onChange={(event) => setSortDir(event.target.value as "asc" | "desc")}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>
        </div>
        {hasFilters && (
          <button
            type="button"
            className="mt-3 text-[13px] font-semibold text-accent-300 hover:underline"
            onClick={() => {
              setSearch("");
              setStatus("");
              setPriority("");
              setProjectId("");
              setAssigneeId("");
            }}
          >
            Clear all filters
          </button>
        )}
      </section>

      <div className="mt-5">
        {tasks === null ? (
          <div className="card animate-pulse p-6" aria-label="Loading tasks">
            <div className="h-4 w-40 rounded bg-white/10" />
            <div className="mt-4 space-y-3">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="h-12 rounded-xl bg-white/5" />
              ))}
            </div>
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title={hasFilters ? "No tasks match these filters" : "No tasks yet"}
            message={
              hasFilters
                ? "Loosen a filter or clear them all to see every task."
                : "Create your first task and assign it to a teammate."
            }
            action={
              <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
                + New task
              </button>
            }
          />
        ) : (
          <>
            <p className="mb-3 text-[13px] text-slate-400">
              Showing <span className="font-bold text-slate-100">{tasks.length}</span> task
              {tasks.length === 1 ? "" : "s"}
            </p>
            <ul className="flex flex-col gap-3">
              {tasks.map((task) => {
                const overdue = isOverdue(task, todayIso);
                return (
                  <li key={task.id} className="card p-4 transition hover:border-accent-400/30 sm:p-5">
                    <div className="flex flex-wrap items-start gap-3">
                      <span
                        className="mt-1 h-9 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: task.projectColor }}
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1">
                        <p
                          className={`font-semibold leading-snug ${
                            task.status === "done" ? "text-slate-400 line-through" : ""
                          }`}
                        >
                          {task.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-400">
                          <span>{task.projectName}</span>
                          <span aria-hidden>·</span>
                          <span className={overdue ? "font-semibold text-rose-300" : ""}>
                            {overdue ? "Overdue · " : "Due "}
                            {formatDate(task.dueDate)}
                          </span>
                          {task.assigneeName && (
                            <>
                              <span aria-hidden>·</span>
                              <span className="inline-flex items-center gap-1.5">
                                <Avatar name={task.assigneeName} color={userColor(task.assigneeId)} size={18} />
                                {task.assigneeName}
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <PriorityBadge priority={task.priority} />
                        <StatusBadge status={task.status} />
                      </div>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/5 pt-3.5">
                      <label className="sr-only" htmlFor={`status-${task.id}`}>
                        Change status of {task.title}
                      </label>
                      <select
                        id={`status-${task.id}`}
                        className="input w-auto px-3 py-1.5 text-[13px]"
                        value={task.status}
                        onChange={(event) =>
                          void handleStatusChange(task, event.target.value as TaskStatus)
                        }
                      >
                        {TASK_STATUSES.map((value) => (
                          <option key={value} value={value}>
                            {STATUS_LABELS[value]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn-ghost px-3.5 py-1.5 text-[13px]"
                        onClick={() => setEditing(task)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-danger px-3.5 py-1.5 text-[13px]"
                        onClick={() => void handleDelete(task)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Create task" : "Edit task"} onClose={() => setEditing(null)}>
          <TaskForm
            projects={projects}
            users={users}
            initial={editing === "new" ? null : editing}
            defaultProjectId={projectId || undefined}
            submitting={submitting}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="card animate-pulse p-8 text-sm text-slate-400">Loading tasks…</div>}>
      <TasksContent />
    </Suspense>
  );
}
