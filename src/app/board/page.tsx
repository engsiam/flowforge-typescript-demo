"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import { api, formatDate } from "@/lib/client";
import { isOverdue, STATUS_LABELS } from "@/lib/logic";
import type { CreateTaskInput } from "@/lib/schemas";
import type { ProjectWithStats, TaskStatus, TaskView, User } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { TaskForm } from "@/components/task-form";
import { Avatar, ConfirmDialog, Modal, PageHeader, PriorityBadge, STATUS_DOT, useToast } from "@/components/ui";
import { TaskPanel } from "@/components/task-panel";
import { IconArrowLeft, IconArrowRight, IconCalendar, IconPlus } from "@/components/icons";

export default function BoardPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<TaskView[] | null>(null);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projectFilter, setProjectFilter] = useState("");
  const [dragOver, setDragOver] = useState<TaskStatus | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [creatingIn, setCreatingIn] = useState<TaskStatus | null>(null);
  const [editing, setEditing] = useState<TaskView | null>(null);
  const [selected, setSelected] = useState<TaskView | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Task awaiting delete confirmation, plus its in-flight state.
  const [deleting, setDeleting] = useState<TaskView | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  // A drag ends with dragend; the click that can follow it must not open
  // the slide-over, so remember when the last drag finished.
  const lastDragEnd = useRef(0);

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
      const updated = await api.patch<TaskView>(`/api/tasks/${task.id}`, { status: nextStatus });
      if (selected?.id === updated.id) setSelected(updated);
      toast("success", `“${task.title}” → ${STATUS_LABELS[nextStatus]}`);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not move task");
      await load();
    }
  }

  function handleDrop(event: DragEvent, status: TaskStatus) {
    event.preventDefault();
    setDragOver(null);
    setDraggingId(null);
    const taskId = event.dataTransfer.getData("text/plain");
    const task = (tasks ?? []).find((item) => item.id === taskId);
    if (task) void moveTask(task, status);
  }

  async function handleSave(input: CreateTaskInput) {
    setSubmitting(true);
    try {
      if (editing) {
        const updated = await api.patch<TaskView>(`/api/tasks/${editing.id}`, input);
        if (selected?.id === updated.id) setSelected(updated);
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

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/api/tasks/${deleting.id}`);
      if (selected?.id === deleting.id) setSelected(null);
      toast("success", `Task “${deleting.title}” deleted`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete task");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Kanban"
        title="Board"
        description="Drag a card to move it, click a card for details, or use the arrow buttons on touch devices."
      >
        <div className="w-full max-w-xs">
          <label className="label" htmlFor="board-project">
            Project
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
      </PageHeader>

      {tasks === null ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4" aria-label="Loading board">
          {TASK_STATUSES.map((status) => (
            <div key={status} className="min-h-64 animate-pulse rounded-lg border border-line bg-panel p-4">
              <div className="h-4 w-24 rounded bg-raise" />
              <div className="mt-4 space-y-3">
                <div className="h-24 rounded-md bg-raise" />
                <div className="h-24 rounded-md bg-raise" />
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
                className={`board-column rounded-lg border p-3 ${
                  dragOver === status && draggingId !== null
                    ? "drop-target"
                    : "border-line bg-panel"
                }`}
              >
                <header className="flex items-center gap-2 px-1.5 pb-3 pt-1">
                  <span
                    className="h-[7px] w-[7px] rounded-full"
                    style={{ backgroundColor: STATUS_DOT[status] }}
                    aria-hidden
                  />
                  <h2 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-soft">
                    {STATUS_LABELS[status]}
                  </h2>
                  <span className="text-[13px] tabular-nums text-ink-muted">{columnTasks.length}</span>
                  <button
                    type="button"
                    aria-label={`Add task to ${STATUS_LABELS[status]}`}
                    className="ml-auto flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-raise hover:text-accent"
                    onClick={() => setCreatingIn(status)}
                  >
                    <IconPlus className="h-4 w-4" />
                  </button>
                </header>

                <div className="flex min-h-28 flex-col gap-2.5">
                  {columnTasks.length === 0 && (
                    <p className="rounded-md border border-dashed border-line px-4 py-8 text-center text-[13px] text-ink-faint">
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
                          // Slight delay so the browser snapshots the card
                          // as the drag ghost before we lift/fade the source.
                          window.setTimeout(() => setDraggingId(task.id), 0);
                        }}
                        onDragEnd={() => {
                          lastDragEnd.current = Date.now();
                          setDraggingId(null);
                          setDragOver(null);
                        }}
                        onClick={() => {
                          if (Date.now() - lastDragEnd.current > 200) setSelected(task);
                        }}
                        className={`board-card cursor-grab rounded-md border border-line bg-raise p-3.5 shadow-panel hover:border-[var(--c-hover-border)] active:cursor-grabbing ${
                          draggingId === task.id ? "dragging" : ""
                        }`}
                      >
                        <p className="text-xs font-medium uppercase tracking-[0.06em] text-ink-muted">
                          {task.projectName}
                        </p>
                        <h3 className="mt-1.5 text-sm font-medium leading-snug text-ink">{task.title}</h3>
                        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
                          <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger" : ""}`}>
                            <IconCalendar className="h-3.5 w-3.5" />
                            {overdue ? "Overdue · " : ""}
                            {formatDate(task.dueDate)}
                          </span>
                          {task.assigneeName && (
                            <Avatar
                              name={task.assigneeName}
                              color={users.find((user) => user.id === task.assigneeId)?.avatarColor}
                              size={22}
                            />
                          )}
                        </div>
                        <div
                          className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-2.5"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <PriorityBadge priority={task.priority} />
                          <div className="ml-auto flex items-center gap-0.5">
                            <button
                              type="button"
                              aria-label={`Move “${task.title}” to previous column`}
                              disabled={statusIndex === 0}
                              onClick={() => {
                                const previous = TASK_STATUSES[statusIndex - 1];
                                if (previous) void moveTask(task, previous);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-panel hover:text-ink disabled:opacity-30"
                            >
                              <IconArrowLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Move “${task.title}” to next column`}
                              disabled={statusIndex === TASK_STATUSES.length - 1}
                              onClick={() => {
                                const next = TASK_STATUSES[statusIndex + 1];
                                if (next) void moveTask(task, next);
                              }}
                              className="flex h-6 w-6 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-panel hover:text-ink disabled:opacity-30"
                            >
                              <IconArrowRight className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              className="rounded-md px-1.5 py-1.5 text-xs font-medium text-ink-soft transition-colors duration-150 hover:bg-panel hover:text-ink"
                              onClick={() => setEditing(task)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="rounded-md px-1.5 py-1.5 text-xs font-medium text-danger transition-colors duration-150 hover:bg-danger/10"
                              onClick={() => setDeleting(task)}
                            >
                              Delete
                            </button>
                          </div>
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

      {deleting !== null && (
        <ConfirmDialog
          title="Delete this task?"
          description={
            <>
              “<span className="font-medium text-ink-soft">{deleting.title}</span>” will be
              permanently deleted from {deleting.projectName}. This cannot be undone.
            </>
          }
          busy={deleteBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}

      {selected !== null && (
        <TaskPanel
          task={selected}
          users={users}
          onClose={() => setSelected(null)}
          onStatusChange={(task, status) => void moveTask(task, status)}
          onEdit={(task) => setEditing(task)}
          onDelete={(task) => setDeleting(task)}
        />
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
