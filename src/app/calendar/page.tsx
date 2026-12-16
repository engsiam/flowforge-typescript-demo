"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { isOverdue, monthGrid, STATUS_LABELS } from "@/lib/logic";
import type { CreateTaskInput } from "@/lib/schemas";
import type { ProjectWithStats, TaskStatus, TaskView, User } from "@/lib/types";
import { ConfirmDialog, Modal, PageHeader, STATUS_DOT, useToast } from "@/components/ui";
import { TaskForm } from "@/components/task-form";
import { TaskPanel } from "@/components/task-panel";
import { IconArrowLeft, IconArrowRight } from "@/components/icons";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Chips shown per day before collapsing into "+n more". */
const MAX_CHIPS = 3;

/**
 * Calendar view: every task placed on its due date in a month grid.
 * Clicking a task opens the same slide-over panel as Tasks/Board.
 */
export default function CalendarPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<TaskView[] | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [editing, setEditing] = useState<TaskView | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState<TaskView | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [selected, setSelected] = useState<TaskView | null>(null);
  // Cursor = first day of the displayed month.
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const load = useCallback(async () => {
    try {
      const [taskList, userList, projectList] = await Promise.all([
        api.get<TaskView[]>("/api/tasks?sortBy=dueDate&sortDir=asc"),
        api.get<User[]>("/api/users"),
        api.get<ProjectWithStats[]>("/api/projects"),
      ]);
      setTasks(taskList);
      setUsers(userList);
      setProjects(projectList);
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed to load calendar");
      setTasks([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const days = useMemo(
    () => monthGrid(cursor.year, cursor.month, todayIso),
    [cursor, todayIso],
  );

  const tasksByDate = useMemo(() => {
    const map = new Map<string, TaskView[]>();
    for (const task of tasks ?? []) {
      if (!task.dueDate) continue;
      const list = map.get(task.dueDate) ?? [];
      list.push(task);
      map.set(task.dueDate, list);
    }
    return map;
  }, [tasks]);

  const monthLabel = new Date(Date.UTC(cursor.year, cursor.month, 1)).toLocaleDateString(
    "en-GB",
    { month: "long", year: "numeric", timeZone: "UTC" },
  );

  function shiftMonth(delta: number) {
    setCursor((current) => {
      const date = new Date(Date.UTC(current.year, current.month + delta, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() };
    });
  }

  async function handleStatusChange(task: TaskView, nextStatus: TaskStatus) {
    try {
      const updated = await api.patch<TaskView>(`/api/tasks/${task.id}`, {
        status: nextStatus,
      });
      if (selected?.id === updated.id) setSelected(updated);
      toast("success", `“${task.title}” → ${STATUS_LABELS[nextStatus]}`);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not update status");
    }
  }

  async function handleSave(input: CreateTaskInput) {
    if (!editing) return;
    setSubmitting(true);
    try {
      const updated = await api.patch<TaskView>(`/api/tasks/${editing.id}`, input);
      if (selected?.id === updated.id) setSelected(updated);
      toast("success", `Task “${input.title}” updated`);
      setEditing(null);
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
        eyebrow="Schedule"
        title="Calendar"
        description="Tasks by due date. Click a task to open its details, comments and status controls."
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              const now = new Date();
              setCursor({ year: now.getFullYear(), month: now.getMonth() });
            }}
          >
            Today
          </button>
          <button
            type="button"
            aria-label="Previous month"
            className="btn-ghost px-2.5"
            onClick={() => shiftMonth(-1)}
          >
            <IconArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next month"
            className="btn-ghost px-2.5"
            onClick={() => shiftMonth(1)}
          >
            <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </PageHeader>

      <h2 className="mt-6 text-lg font-semibold tracking-[-0.02em] text-ink">{monthLabel}</h2>

      {tasks === null ? (
        <div
          className="mt-4 grid animate-pulse grid-cols-7 gap-px overflow-hidden rounded-lg border border-line bg-line"
          aria-label="Loading calendar"
        >
          {Array.from({ length: 42 }).map((_, index) => (
            <div key={index} className="min-h-24 bg-panel p-2">
              <div className="h-3 w-6 rounded bg-raise" />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-lg border border-line bg-panel shadow-panel">
          <div className="min-w-[720px]">
            <div className="grid grid-cols-7 border-b border-line">
              {WEEKDAYS.map((day) => (
                <p
                  key={day}
                  className="px-3 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint"
                >
                  {day}
                </p>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {days.map((day, index) => {
                const dayTasks = tasksByDate.get(day.date) ?? [];
                return (
                  <div
                    key={day.date}
                    className={`min-h-28 border-line p-2 ${
                      index % 7 !== 6 ? "border-r" : ""
                    } ${index < 35 ? "border-b" : ""} ${
                      day.inMonth ? "" : "bg-raise/40"
                    } ${day.isToday ? "bg-accent-dim" : ""}`}
                  >
                    <p
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                        day.isToday
                          ? "bg-accent font-bold text-black"
                          : day.inMonth
                            ? "text-ink-soft"
                            : "text-ink-faint"
                      }`}
                    >
                      {day.dayOfMonth}
                    </p>
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {dayTasks.slice(0, MAX_CHIPS).map((task) => {
                        const overdue = isOverdue(task, todayIso);
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => setSelected(task)}
                              title={`${task.title} · ${task.projectName} · ${STATUS_LABELS[task.status]}`}
                              className={`flex w-full items-center gap-1.5 rounded border border-line bg-raise px-1.5 py-1 text-left text-[11px] leading-tight transition-colors duration-150 hover:border-[var(--c-hover-border)] hover:text-ink ${
                                task.status === "done"
                                  ? "text-ink-faint line-through"
                                  : overdue
                                    ? "font-medium text-danger"
                                    : "text-ink-soft"
                              }`}
                            >
                              <span
                                aria-hidden
                                className="h-[6px] w-[6px] shrink-0 rounded-full"
                                style={{ backgroundColor: STATUS_DOT[task.status] }}
                              />
                              <span className="truncate">{task.title}</span>
                            </button>
                          </li>
                        );
                      })}
                      {dayTasks.length > MAX_CHIPS && (
                        <li className="px-1 text-[11px] text-ink-faint">
                          +{dayTasks.length - MAX_CHIPS} more
                        </li>
                      )}
                    </ul>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
        {(Object.keys(STATUS_LABELS) as TaskStatus[]).map((status) => (
          <span key={status} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-[7px] w-[7px] rounded-full"
              style={{ backgroundColor: STATUS_DOT[status] }}
            />
            {STATUS_LABELS[status]}
          </span>
        ))}
        <span className="text-danger">Red = overdue</span>
      </p>

      {selected !== null && (
        <TaskPanel
          task={selected}
          users={users}
          onClose={() => setSelected(null)}
          onStatusChange={(task, status) => void handleStatusChange(task, status)}
          onEdit={(task) => setEditing(task)}
          onDelete={(task) => setDeleting(task)}
        />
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

      {editing !== null && (
        <Modal title="Edit task" onClose={() => setEditing(null)}>
          <TaskForm
            projects={projects}
            users={users}
            initial={editing}
            submitting={submitting}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}
