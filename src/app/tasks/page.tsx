"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, downloadTextFile, formatDate } from "@/lib/client";
import { isOverdue, PRIORITY_LABELS, STATUS_LABELS, toCsv } from "@/lib/logic";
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
  ConfirmDialog,
  EmptyState,
  Modal,
  PageHeader,
  PriorityBadge,
  StatusBadge,
  useToast,
} from "@/components/ui";
import { TaskPanel } from "@/components/task-panel";
import { IconCalendar, IconDownload, IconPlus, IconSearch } from "@/components/icons";

function TasksContent() {
  const toast = useToast();
  const router = useRouter();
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
  const [selected, setSelected] = useState<TaskView | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Task awaiting delete confirmation, plus its in-flight state.
  const [deleting, setDeleting] = useState<TaskView | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  // Bulk selection: ids checked in the list, acted on together.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const deepLinkHandled = useRef<string | null>(null);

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

  // Command palette deep links: ?new=1 opens create, ?task=<id> opens the
  // slide-over. The URL is cleaned so a refresh does not reopen them.
  useEffect(() => {
    const key = searchParams.toString();
    if (deepLinkHandled.current === key) return;
    if (searchParams.get("new") === "1") {
      deepLinkHandled.current = key;
      setEditing("new");
      router.replace("/tasks", { scroll: false });
      return;
    }
    const taskId = searchParams.get("task");
    if (taskId) {
      deepLinkHandled.current = key;
      api
        .get<TaskView[]>("/api/tasks")
        .then((all) => {
          const found = all.find((task) => task.id === taskId);
          if (found) setSelected(found);
        })
        .catch(() => {})
        .finally(() => router.replace("/tasks", { scroll: false }));
    }
  }, [router, searchParams]);

  async function handleSave(input: CreateTaskInput) {
    setSubmitting(true);
    try {
      if (editing === "new") {
        await api.post<TaskView>("/api/tasks", input);
        toast("success", `Task “${input.title}” created`);
      } else if (editing) {
        const updated = await api.patch<TaskView>(`/api/tasks/${editing.id}`, input);
        if (selected?.id === updated.id) setSelected(updated);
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
      const updated = await api.patch<TaskView>(`/api/tasks/${task.id}`, { status: nextStatus });
      if (selected?.id === updated.id) setSelected(updated);
      toast("success", `“${task.title}” → ${STATUS_LABELS[nextStatus]}`);
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not update status");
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
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete task");
    } finally {
      setDeleteBusy(false);
    }
  }

  function exportCsv() {
    const rows = (tasks ?? []).map((task) => [
      task.title,
      task.projectName,
      STATUS_LABELS[task.status],
      PRIORITY_LABELS[task.priority],
      task.assigneeName ?? "",
      task.dueDate ?? "",
      task.createdAt.slice(0, 10),
      task.description,
    ]);
    downloadTextFile(
      `flowforge-tasks-${todayIso}.csv`,
      toCsv(
        ["Title", "Project", "Status", "Priority", "Assignee", "Due date", "Created", "Description"],
        rows,
      ),
    );
    toast("success", `Exported ${rows.length} task${rows.length === 1 ? "" : "s"} to CSV`);
  }

  function toggleSelected(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function bulkSetStatus(nextStatus: TaskStatus) {
    const ids = [...selectedIds];
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      // Sequential PATCHes keep activity-log order predictable.
      for (const id of ids) {
        await api.patch<TaskView>(`/api/tasks/${id}`, { status: nextStatus });
      }
      toast("success", `${ids.length} task${ids.length === 1 ? "" : "s"} → ${STATUS_LABELS[nextStatus]}`);
      setSelectedIds(new Set());
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Bulk update failed");
      await loadTasks();
    } finally {
      setBulkBusy(false);
    }
  }

  async function confirmBulkDelete() {
    const ids = [...selectedIds];
    setBulkBusy(true);
    try {
      for (const id of ids) {
        await api.delete(`/api/tasks/${id}`);
      }
      toast("success", `${ids.length} task${ids.length === 1 ? "" : "s"} deleted`);
      setSelectedIds(new Set());
      setBulkDeleting(false);
      await loadTasks();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Bulk delete failed");
      await loadTasks();
    } finally {
      setBulkBusy(false);
    }
  }

  const hasFilters = Boolean(search || status || priority || projectId || assigneeId);

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Workspace"
        title="Tasks"
        description="Every task across the workspace. Filter by project, person or status to find what you need."
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            onClick={exportCsv}
            disabled={!tasks || tasks.length === 0}
          >
            <IconDownload className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setEditing("new")}
            disabled={projects.length === 0}
          >
            <IconPlus className="h-4 w-4" />
            New task
          </button>
        </div>
      </PageHeader>

      <section className="card mt-6 p-4 sm:p-5" aria-label="Task filters">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="xl:col-span-2">
            <label className="label" htmlFor="task-search">
              Search
            </label>
            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
              <input
                id="task-search"
                data-search-input
                className="input pl-9"
                placeholder="Search title or description"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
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
            className="mt-3 text-[13px] font-medium text-accent hover:underline"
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
            <div className="h-4 w-40 rounded bg-raise" />
            <div className="mt-4 space-y-3">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="h-12 rounded-md bg-raise" />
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
                <IconPlus className="h-4 w-4" />
                New task
              </button>
            }
          />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-3">
              <p className="text-[13px] text-ink-muted">
                {tasks.length} task{tasks.length === 1 ? "" : "s"}
                {hasFilters ? " match the current filters" : " in the workspace"}
              </p>
              <label className="flex cursor-pointer items-center gap-1.5 text-[13px] text-ink-muted hover:text-ink">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-[#B4F224]"
                  checked={tasks.length > 0 && selectedIds.size === tasks.length}
                  onChange={(event) =>
                    setSelectedIds(
                      event.target.checked ? new Set(tasks.map((task) => task.id)) : new Set(),
                    )
                  }
                />
                Select all
              </label>
            </div>

            {selectedIds.size > 0 && (
              <div
                className="fade-up mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-accent/40 bg-accent-dim px-4 py-3"
                role="region"
                aria-label="Bulk actions"
              >
                <span className="text-[13px] font-medium text-ink">
                  {selectedIds.size} selected
                </span>
                <label className="sr-only" htmlFor="bulk-status">
                  Set status for selected tasks
                </label>
                <select
                  id="bulk-status"
                  className="input w-auto px-2.5 py-1.5 text-[13px]"
                  value=""
                  disabled={bulkBusy}
                  onChange={(event) => {
                    if (event.target.value) {
                      void bulkSetStatus(event.target.value as TaskStatus);
                    }
                  }}
                >
                  <option value="">Set status…</option>
                  {TASK_STATUSES.map((value) => (
                    <option key={value} value={value}>
                      {STATUS_LABELS[value]}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10 disabled:opacity-50"
                  disabled={bulkBusy}
                  onClick={() => setBulkDeleting(true)}
                >
                  Delete selected
                </button>
                <button
                  type="button"
                  className="ml-auto text-[13px] font-medium text-ink-muted hover:text-ink"
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear
                </button>
              </div>
            )}
            <div className="overflow-hidden rounded-lg border border-line bg-panel shadow-panel">
              <ul className="divide-y divide-line">
                {tasks.map((task) => {
                  const overdue = isOverdue(task, todayIso);
                  return (
                    <li
                      key={task.id}
                      onClick={() => setSelected(task)}
                      className="cursor-pointer px-5 py-4 transition-colors duration-150 hover:bg-raise"
                    >
                      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                        <input
                          type="checkbox"
                          aria-label={`Select task “${task.title}”`}
                          className="mt-1 h-4 w-4 shrink-0 accent-[#B4F224]"
                          checked={selectedIds.has(task.id)}
                          onClick={(event) => event.stopPropagation()}
                          onChange={() => toggleSelected(task.id)}
                        />
                        <div className="min-w-0 flex-1 basis-64">
                          <p
                            className={`text-[15px] font-medium leading-snug ${
                              task.status === "done" ? "text-ink-muted line-through" : "text-ink"
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-muted">
                            <span>{task.projectName}</span>
                            <span aria-hidden className="text-line">|</span>
                            <span
                              className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-danger" : ""}`}
                            >
                              <IconCalendar className="h-3.5 w-3.5" />
                              {overdue ? "Overdue · " : "Due "}
                              {formatDate(task.dueDate)}
                            </span>
                            {task.assigneeName && (
                              <>
                                <span aria-hidden className="text-line">|</span>
                                <span className="inline-flex items-center gap-1.5">
                                  <Avatar
                                    name={task.assigneeName}
                                    color={users.find((user) => user.id === task.assigneeId)?.avatarColor}
                                    size={18}
                                  />
                                  {task.assigneeName}
                                </span>
                              </>
                            )}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-4 pt-0.5">
                          <PriorityBadge priority={task.priority} />
                          <StatusBadge status={task.status} />
                        </div>
                      </div>
                      <div
                        className="mt-3 flex flex-wrap items-center gap-2"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <label className="sr-only" htmlFor={`status-${task.id}`}>
                          Change status of {task.title}
                        </label>
                        <select
                          id={`status-${task.id}`}
                          className="input w-auto px-2.5 py-1.5 text-[13px]"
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
                          className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-soft transition-colors hover:bg-raise hover:text-ink"
                          onClick={() => setEditing(task)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10"
                          onClick={() => setDeleting(task)}
                        >
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        )}
      </div>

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

      {bulkDeleting && (
        <ConfirmDialog
          title={`Delete ${selectedIds.size} task${selectedIds.size === 1 ? "" : "s"}?`}
          description="The selected tasks and their comments will be permanently deleted. This cannot be undone."
          busy={bulkBusy}
          onCancel={() => setBulkDeleting(false)}
          onConfirm={() => void confirmBulkDelete()}
        />
      )}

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
    <Suspense
      fallback={<div className="card animate-pulse p-8 text-[13px] text-ink-muted">Loading tasks…</div>}
    >
      <TasksContent />
    </Suspense>
  );
}
