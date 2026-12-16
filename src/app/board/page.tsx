"use client";

import { useCallback, useEffect, useMemo, useState, type DragEvent } from "react";
import { api, formatDate } from "@/lib/client";
import { isOverdue, STATUS_LABELS } from "@/lib/logic";
import type { CreateTaskInput } from "@/lib/schemas";
import type { ProjectWithStats, TaskStatus, TaskView, User } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { TaskForm } from "@/components/task-form";
import { Avatar, Modal, PriorityBadge, useToast } from "@/components/ui";

const COLUMN_ACCENT: Record<TaskStatus, string> = {
  todo: "#94a3b8",
  in_progress: "#38bdf8",
  in_review: "#a78bfa",
  done: "#34d399",
};

export default function BoardPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<TaskView[] | null>(null);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [creatingIn, setCreatingIn] = useState<TaskStatus | null>(null);
  const [editing, setEditing] = useState<TaskView | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const load = useCallback(async () => {
    try {
      const [taskList, projectList, userList] = await Promise.all([
        api.get<TaskView[]>("/api/tasks?sortBy=priority&sortDir=desc"),
        api.get<ProjectWithStats[]>("/api/projects"),
        api.get<User[]>("/api/users"),
      ]);
      setTasks(taskList);
      setProjects(projectList);
      setUsers(userList);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed to load board");
      setTasks([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const visible = (tasks ?? []).filter(
    (task) => !projectFilter || task.projectId === projectFilter,
  );

  async function moveTask(task: TaskView, nextStatus: TaskStatus) {
    if (task.status === nextStatus) return;
    // Optimistic update, then persist through the REST API.
    setTasks((current) =>
      (current ?? []).map((item) => (item.id === task.id ? { ...item, status: nextStatus } : item)),
    );
    try {
      await api.patch<TaskView>(`/api/tasks/${task.id}`, { status: nextStatus });
      toast("success", `“${task.title}” → ${STATUS_LABELS[nextStatus]}`);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not move task");
      await load();
    }
  }

  function handleDrop(event: DragEvent, status: TaskStatus) {
    event.preventDefault();
    setDragOver(null);
    const taskId = event.dataTransfer.getData("text/plain");
    const task = (tasks ?? []).find((item) => item.id === taskId);
    if (task) void moveTask(task, status);
  }

  async function handleSave(input: CreateTaskInput) {
    setSubmitting(true);
    try {
      if (editing) {
        await api.patch<TaskView>(`/api/tasks/${editing.id}`, input);
        toast("success", `Task “${input.title}” updated`);
      } else {
        await api.post<TaskView>("/api/tasks", input);
        toast("success", `Task “${input.title}” created`);
      }
      setEditing(null);
      setCreatingIn(null);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not save task");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(task: TaskView) {
    if (!window.confirm(`Delete task “${task.title}”?`)) return;
    try {
      await api.delete(`/api/tasks/${task.id}`);
      toast("success", `Task “${task.title}” deleted`);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete task");
    }
  }

  const userColor = (id: string | null) =>
    users.find((user) => user.id === id)?.avatarColor ?? "#64748b";

  return (
    <div className="fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">Kanban</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Board</h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Drag a card to another column (or use the arrow buttons on touch devices) — the move is
            saved instantly through <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-accent-300">PATCH /api/tasks/[id]</code>.
          </p>
        </div>
        <div className="w-full max-w-xs">
          <label className="label" htmlFor="board-project">
            Filter by project
          </label>
          <select
            id="board-project"
            className="input"
            value={projectFilter}
            onChange={(event) => setProjectFilter(event.target.value)}
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {tasks === null ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Loading board">
          {TASK_STATUSES.map((status) => (
            <div key={status} className="card min-h-64 animate-pulse p-4">
              <div className="h-4 w-24 rounded bg-white/10" />
              <div className="mt-4 space-y-3">
                <div className="h-24 rounded-2xl bg-white/5" />
                <div className="h-24 rounded-2xl bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
          {TASK_STATUSES.map((status) => {
            const columnTasks = visible.filter((task) => task.status === status);
            const statusIndex = TASK_STATUSES.indexOf(status);
            return (
              <section
                key={status}
                aria-label={`${STATUS_LABELS[status]} column`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(status);
                }}
                onDragLeave={() => setDragOver((current) => (current === status ? null : current))}
                onDrop={(event) => handleDrop(event, status)}
                className={`rounded-3xl border p-3.5 transition ${
                  dragOver === status
                    ? "border-accent-400/60 bg-accent-500/10"
                    : "border-white/10 bg-ink-950/40"
                }`}
              >
                <header className="flex items-center gap-2 px-1.5 pb-3">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: COLUMN_ACCENT[status] }}
                    aria-hidden
                  />
                  <h2 className="text-sm font-bold uppercase tracking-wider">{STATUS_LABELS[status]}</h2>
                  <span className="badge bg-white/10 text-slate-300">{columnTasks.length}</span>
                  <button
                    type="button"
                    aria-label={`Add task to ${STATUS_LABELS[status]}`}
                    className="ml-auto flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-base text-slate-300 transition hover:bg-accent-500 hover:text-white"
                    onClick={() => setCreatingIn(status)}
                  >
                    +
                  </button>
                </header>

                <div className="flex min-h-28 flex-col gap-3">
                  {columnTasks.length === 0 && (
                    <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-[13px] text-slate-500">
                      Drop tasks here
                    </p>
                  )}
                  {columnTasks.map((task) => {
                    const overdue = isOverdue(task, todayIso);
                    return (
                      <article
                        key={task.id}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", task.id);
                          event.dataTransfer.effectAllowed = "move";
                        }}
                        className="card cursor-grab p-4 transition hover:border-accent-400/40 active:cursor-grabbing"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className="badge max-w-[70%] truncate text-white"
                            style={{ backgroundColor: `${task.projectColor}33`, color: task.projectColor }}
                            title={task.projectName}
                          >
                            {task.projectName}
                          </span>
                          <PriorityBadge priority={task.priority} />
                        </div>
                        <h3 className="mt-2.5 text-sm font-semibold leading-snug">{task.title}</h3>
                        <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                          <span className={overdue ? "font-semibold text-rose-300" : ""}>
                            {overdue ? "Overdue · " : ""}
                            {formatDate(task.dueDate)}
                          </span>
                          {task.assigneeName && (
                            <Avatar name={task.assigneeName} color={userColor(task.assigneeId)} size={24} />
                          )}
                        </div>
                        <div className="mt-3 flex items-center gap-1.5 border-t border-white/5 pt-3">
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” to previous column`}
                            disabled={statusIndex === 0}
                            onClick={() => {
                              const previous = TASK_STATUSES[statusIndex - 1];
                              if (previous) void moveTask(task, previous);
                            }}
                            className="flex h-7 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-30"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            aria-label={`Move “${task.title}” to next column`}
                            disabled={statusIndex === TASK_STATUSES.length - 1}
                            onClick={() => {
                              const next = TASK_STATUSES[statusIndex + 1];
                              if (next) void moveTask(task, next);
                            }}
                            className="flex h-7 w-8 items-center justify-center rounded-lg bg-white/5 text-slate-300 transition hover:bg-white/10 disabled:opacity-30"
                          >
                            →
                          </button>
                          <button
                            type="button"
                            className="ml-auto rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                            onClick={() => setEditing(task)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/15"
                            onClick={() => void handleDelete(task)}
                          >
                            Delete
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {(creatingIn !== null || editing !== null) && (
        <Modal
          title={editing ? "Edit task" : `New task · ${STATUS_LABELS[creatingIn ?? "todo"]}`}
          onClose={() => {
            setCreatingIn(null);
            setEditing(null);
          }}
        >
          <TaskForm
            projects={projects}
            users={users}
            initial={editing}
            defaultProjectId={projectFilter || undefined}
            defaultStatus={creatingIn ?? undefined}
            submitting={submitting}
            onSubmit={handleSave}
            onCancel={() => {
              setCreatingIn(null);
              setEditing(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}
