"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api } from "@/lib/client";
import type { CreateProjectInput } from "@/lib/schemas";
import type { ProjectStatus, ProjectWithStats } from "@/lib/types";
import { PROJECT_STATUSES } from "@/lib/types";
import { EmptyState, LoadingGrid, Modal, ProgressBar, useToast } from "@/components/ui";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
};

const STATUS_STYLE: Record<ProjectStatus, string> = {
  active: "bg-emerald-400/15 text-emerald-300",
  on_hold: "bg-amber-400/15 text-amber-300",
  completed: "bg-sky-400/15 text-sky-300",
};

const COLOR_CHOICES = ["#14b8a6", "#8b5cf6", "#f59e0b", "#38bdf8", "#ec4899", "#34d399", "#f97316"];

export default function ProjectsPage() {
  const toast = useToast();
  const [projects, setProjects] = useState<ProjectWithStats[] | null>(null);
  const [editing, setEditing] = useState<ProjectWithStats | "new" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      setProjects(await api.get<ProjectWithStats[]>("/api/projects"));
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Failed to load projects");
      setProjects([]);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(input: CreateProjectInput) {
    setSubmitting(true);
    try {
      if (editing === "new") {
        await api.post<ProjectWithStats>("/api/projects", input);
        toast("success", `Project “${input.name}” created`);
      } else if (editing) {
        await api.patch<ProjectWithStats>(`/api/projects/${editing.id}`, input);
        toast("success", `Project “${input.name}” updated`);
      }
      setEditing(null);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not save project");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(project: ProjectWithStats) {
    if (!window.confirm(`Delete “${project.name}” and its ${project.taskCount} task(s)?`)) return;
    try {
      await api.delete(`/api/projects/${project.id}`);
      toast("success", `Project “${project.name}” deleted`);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete project");
    }
  }

  const visible = (projects ?? []).filter((project) =>
    `${project.name} ${project.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">Workspace</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Projects</h1>
          <p className="mt-2 text-sm text-slate-400">
            Full CRUD against <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-accent-300">/api/projects</code> with
            zod validation on the server.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
          + New project
        </button>
      </div>

      <div className="mt-6 max-w-md">
        <label className="sr-only" htmlFor="project-search">
          Search projects
        </label>
        <input
          id="project-search"
          className="input"
          placeholder="Search projects…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="mt-5">
        {projects === null ? (
          <LoadingGrid cards={3} />
        ) : visible.length === 0 ? (
          <EmptyState
            title={search ? "No projects match your search" : "No projects yet"}
            message={
              search
                ? "Try a different search term, or create a new project."
                : "Create your first project to start organising tasks."
            }
            action={
              <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
                + New project
              </button>
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visible.map((project) => (
              <article key={project.id} className="card group p-6 transition hover:border-accent-400/30">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-base font-extrabold text-white"
                      style={{ background: `linear-gradient(135deg, ${project.color}, #8b5cf6)` }}
                      aria-hidden
                    >
                      {project.name.slice(0, 1).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold">{project.name}</h2>
                      <span className={`badge mt-1 ${STATUS_STYLE[project.status]}`}>
                        {STATUS_LABEL[project.status]}
                      </span>
                    </div>
                  </div>
                  <span className="shrink-0 text-2xl font-extrabold tracking-tight">{project.progress}%</span>
                </div>

                <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-relaxed text-slate-400">
                  {project.description || "No description yet."}
                </p>

                <div className="mt-4">
                  <ProgressBar value={project.progress} color={project.color} />
                  <p className="mt-2 text-[13px] text-slate-400">
                    {project.doneCount} of {project.taskCount} tasks done
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <Link href={`/tasks?projectId=${project.id}`} className="btn-ghost px-3.5 py-2 text-[13px]">
                    View tasks
                  </Link>
                  <button
                    type="button"
                    className="btn-ghost px-3.5 py-2 text-[13px]"
                    onClick={() => setEditing(project)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn-danger px-3.5 py-2 text-[13px]"
                    onClick={() => void handleDelete(project)}
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {editing !== null && (
        <Modal title={editing === "new" ? "Create project" : "Edit project"} onClose={() => setEditing(null)}>
          <ProjectForm
            initial={editing === "new" ? null : editing}
            submitting={submitting}
            onSubmit={handleSave}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </div>
  );
}

function ProjectForm({
  initial,
  submitting,
  onSubmit,
  onCancel,
}: {
  initial: ProjectWithStats | null;
  submitting: boolean;
  onSubmit: (input: CreateProjectInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? "active");
  const [color, setColor] = useState(initial?.color ?? COLOR_CHOICES[0]!);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSubmit({ name: name.trim(), description: description.trim(), status, color });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="project-name">
          Name *
        </label>
        <input
          id="project-name"
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Client Website Redesign"
          required
          minLength={2}
          maxLength={80}
          autoFocus
        />
      </div>
      <div>
        <label className="label" htmlFor="project-description">
          Description
        </label>
        <textarea
          id="project-description"
          className="input min-h-20 resize-y"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="What is this project about?"
          maxLength={500}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="project-status">
            Status
          </label>
          <select
            id="project-status"
            className="input"
            value={status}
            onChange={(event) => setStatus(event.target.value as ProjectStatus)}
          >
            {PROJECT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className="label">Accent color</span>
          <div className="flex flex-wrap gap-2 pt-1">
            {COLOR_CHOICES.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-label={`Use color ${choice}`}
                aria-pressed={color === choice}
                onClick={() => setColor(choice)}
                className={`h-8 w-8 rounded-full transition ${
                  color === choice ? "ring-2 ring-white ring-offset-2 ring-offset-ink-850" : "hover:scale-110"
                }`}
                style={{ backgroundColor: choice }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="mt-1 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel} disabled={submitting}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? "Saving…" : initial ? "Save changes" : "Create project"}
        </button>
      </div>
    </form>
  );
}
