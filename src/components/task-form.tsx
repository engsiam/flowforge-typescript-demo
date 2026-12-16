"use client";

import { useState, type FormEvent } from "react";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/logic";
import type { CreateTaskInput } from "@/lib/schemas";
import type { ProjectWithStats, TaskPriority, TaskStatus, TaskView, User } from "@/lib/types";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/lib/types";

interface TaskFormProps {
  projects: ProjectWithStats[];
  users: User[];
  initial?: TaskView | null;
  defaultProjectId?: string;
  defaultStatus?: TaskStatus;
  submitting: boolean;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  onCancel: () => void;
}

export function TaskForm({
  projects,
  users,
  initial,
  defaultProjectId,
  defaultStatus,
  submitting,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [projectId, setProjectId] = useState(
    initial?.projectId ?? defaultProjectId ?? projects[0]?.id ?? "",
  );
  const [status, setStatus] = useState<TaskStatus>(initial?.status ?? defaultStatus ?? "todo");
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? "medium");
  const [assigneeId, setAssigneeId] = useState<string>(initial?.assigneeId ?? "");
  const [dueDate, setDueDate] = useState<string>(initial?.dueDate ?? "");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      projectId,
      status,
      priority,
      assigneeId: assigneeId || null,
      dueDate: dueDate || null,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="task-title">
          Title *
        </label>
        <input
          id="task-title"
          className="input"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Integrate Stripe webhooks"
          required
          minLength={2}
          maxLength={140}
          autoFocus
        />
      </div>

      <div>
        <label className="label" htmlFor="task-description">
          Description
        </label>
        <textarea
          id="task-description"
          className="input min-h-20 resize-y"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What does done look like?"
          maxLength={1000}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="task-project">
            Project *
          </label>
          <select
            id="task-project"
            className="input"
            value={projectId}
            onChange={(event) => setProjectId(event.target.value)}
            required
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-assignee">
            Assignee
          </label>
          <select
            id="task-assignee"
            className="input"
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
          >
            <option value="">Unassigned</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-status">
            Status
          </label>
          <select
            id="task-status"
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value as TaskStatus)}
          >
            {TASK_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="task-priority">
            Priority
          </label>
          <select
            id="task-priority"
            className="input"
            value={priority}
            onChange={(event) => setPriority(event.target.value as TaskPriority)}
          >
            {TASK_PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {PRIORITY_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="task-due">
          Due date
        </label>
        <input
          id="task-due"
          type="date"
          className="input"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
        />
      </div>

      <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting || !projectId}>
          {submitting ? "Saving…" : initial ? "Save changes" : "Create task"}
        </button>
      </div>
    </form>
  );
}
