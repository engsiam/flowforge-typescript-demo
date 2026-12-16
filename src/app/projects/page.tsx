"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, downloadTextFile } from "@/lib/client";
import type { CreateProjectInput } from "@/lib/schemas";
import type { ProjectStatus, ProjectWithStats, TaskView, User } from "@/lib/types";
import { PROJECT_STATUSES } from "@/lib/types";
import {
  AvatarStack,
  ConfirmDialog,
  EmptyState,
  LoadingGrid,
  Modal,
  PageHeader,
  ProgressBar,
  useToast,
} from "@/components/ui";
import { IconArrowRight, IconDownload, IconPlus, IconSearch } from "@/components/icons";
import { toCsv } from "@/lib/logic";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: "Active",
  on_hold: "On hold",
  completed: "Completed",
};

const STATUS_DOT: Record<ProjectStatus, string> = {
  active: "#B4F224",
  on_hold: "#FDB022",
  completed: "#62666D",
};

const COLOR_CHOICES = ["#B4F224", "#4CC2FF", "#A78BFA", "#F97066", "#FDB022", "#34D399", "#8A8F98"];

function ProjectsContent() {
  const toast = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<ProjectWithStats[] | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<TaskView[]>([]);
  const [editing, setEditing] = useState<ProjectWithStats | "new" | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Project awaiting delete confirmation, plus its in-flight state.
  const [deleting, setDeleting] = useState<ProjectWithStats | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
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
    // Team avatars per project: owner plus everyone with a task in it.
    Promise.all([api.get<User[]>("/api/users"), api.get<TaskView[]>("/api/tasks")])
      .then(([userList, taskList]) => {
        setUsers(userList);
        setTasks(taskList);
      })
      .catch(() => {});
  }, [load]);

  // Command palette deep link: /projects?new=1 opens the create dialog.
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      setEditing("new");
      router.replace("/projects", { scroll: false });
    }
  }, [router, searchParams]);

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

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/api/projects/${deleting.id}`);
      toast("success", `Project “${deleting.name}” deleted`);
      setDeleting(null);
      await load();
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not delete project");
    } finally {
      setDeleteBusy(false);
    }
  }

  const visible = (projects ?? []).filter((project) =>
    `${project.name} ${project.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="fade-up">
      <PageHeader
        eyebrow="Workspace"
        title="Projects"
        description="Everything the team is working on, and how far each piece has come."
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost"
            disabled={!projects || projects.length === 0}
            onClick={() => {
              const rows = (projects ?? []).map((project) => [
                project.name,
                STATUS_LABEL[project.status],
                project.taskCount,
                project.doneCount,
                `${project.progress}%`,
                project.createdAt.slice(0, 10),
                project.description,
              ]);
              downloadTextFile(
                `flowforge-projects-${new Date().toISOString().slice(0, 10)}.csv`,
                toCsv(
                  ["Name", "Status", "Tasks", "Done", "Progress", "Created", "Description"],
                  rows,
                ),
              );
              toast("success", `Exported ${rows.length} project${rows.length === 1 ? "" : "s"} to CSV`);
            }}
          >
            <IconDownload className="h-4 w-4" />
            Export CSV
          </button>
          <button type="button" className="btn-primary" onClick={() => setEditing("new")}>
            <IconPlus className="h-4 w-4" />
            New project
          </button>
        </div>
      </PageHeader>

      <div className="relative mt-6 max-w-sm">
        <label className="sr-only" htmlFor="project-search">
          Search projects
        </label>
        <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
        <input
          id="project-search"
          data-search-input
          className="input pl-9"
          placeholder="Search projects"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="mt-5">
        {projects === null ? (
          <LoadingGrid cards={4} />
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
                <IconPlus className="h-4 w-4" />
                New project
              </button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-lg border border-line bg-panel shadow-panel">
            <ul className="divide-y divide-line">
              {visible.map((project) => (
                <li key={project.id} className="px-5 py-5 transition-colors hover:bg-raise sm:px-6">
                  <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                    <div className="min-w-0 max-w-xl">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <span
                          aria-hidden
                          className="h-2 w-2 shrink-0 rounded-[3px]"
                          style={{ backgroundColor: project.color }}
                        />
                        <h2 className="text-[15px] font-semibold leading-snug tracking-[-0.02em]">
                          {project.name}
                        </h2>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-raise px-2.5 py-1 text-xs text-ink-muted">
                          <span
                            aria-hidden
                            className="h-[7px] w-[7px] rounded-full"
                            style={{ backgroundColor: STATUS_DOT[project.status] }}
                          />
                          {STATUS_LABEL[project.status]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-muted">
                        {project.description || "No description yet."}
                      </p>
                    </div>
                    <div className="w-full shrink-0 sm:w-52">
                      <div className="flex items-baseline justify-between text-[13px] text-ink-muted">
                        <span>
                          {project.doneCount} of {project.taskCount} tasks done
                        </span>
                        <span className="text-base font-semibold tabular-nums text-ink">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="mt-2">
                        <ProgressBar value={project.progress} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {(() => {
                      const memberIds = new Set<string>([project.ownerId]);
                      for (const task of tasks) {
                        if (task.projectId === project.id && task.assigneeId) {
                          memberIds.add(task.assigneeId);
                        }
                      }
                      const members = users.filter((user) => memberIds.has(user.id));
                      return members.length > 0 ? (
                        <span className="mr-2">
                          <AvatarStack
                            people={members.map((user) => ({
                              name: user.name,
                              color: user.avatarColor,
                            }))}
                            size={24}
                          />
                        </span>
                      ) : null;
                    })()}
                    <Link
                      href={`/tasks?projectId=${project.id}`}
                      className="inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline"
                    >
                      View tasks
                      <IconArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <span aria-hidden className="text-line">|</span>
                    <button
                      type="button"
                      className="text-[13px] font-medium text-ink-soft hover:text-ink hover:underline"
                      onClick={() => setEditing(project)}
                    >
                      Edit
                    </button>
                    <span aria-hidden className="text-line">|</span>
                    <button
                      type="button"
                      className="text-[13px] font-medium text-danger hover:underline"
                      onClick={() => setDeleting(project)}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {deleting !== null && (
        <ConfirmDialog
          title={`Delete “${deleting.name}”?`}
          description={
            <>
              This permanently deletes the project and its{" "}
              <span className="font-medium text-ink-soft">
                {deleting.taskCount} task{deleting.taskCount === 1 ? "" : "s"}
              </span>
              . This cannot be undone.
            </>
          }
          busy={deleteBusy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => void confirmDelete()}
        />
      )}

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
          <span className="label">Colour</span>
          <div className="flex flex-wrap gap-2 pt-1">
            {COLOR_CHOICES.map((choice) => (
              <button
                key={choice}
                type="button"
                aria-label={`Use color ${choice}`}
                aria-pressed={color === choice}
                onClick={() => setColor(choice)}
                className={`h-8 w-8 rounded-full border border-white/10 transition duration-150 ${
                  color === choice ? "ring-2 ring-accent ring-offset-2 ring-offset-panel" : "hover:ring-1 hover:ring-line hover:ring-offset-2 hover:ring-offset-panel"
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

export default function ProjectsPage() {
  return (
    <Suspense
      fallback={<div className="card animate-pulse p-8 text-[13px] text-ink-muted">Loading projects…</div>}
    >
      <ProjectsContent />
    </Suspense>
  );
}
