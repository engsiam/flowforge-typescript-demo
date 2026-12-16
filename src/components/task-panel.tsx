"use client";

import { useEffect, useState, type FormEvent } from "react";
import { api, formatDate, timeAgo } from "@/lib/client";
import { isOverdue, STATUS_LABELS } from "@/lib/logic";
import type { CommentView, TaskStatus, TaskView, User } from "@/lib/types";
import { TASK_STATUSES } from "@/lib/types";
import { Avatar, PriorityBadge, STATUS_DOT, StatusBadge, useToast } from "./ui";
import { IconCalendar, IconClock, IconMessage, IconPencil, IconTrash, IconX } from "./icons";

interface TaskPanelProps {
  task: TaskView;
  users: User[];
  onClose: () => void;
  onStatusChange: (task: TaskView, status: TaskStatus) => void;
  onEdit: (task: TaskView) => void;
  onDelete: (task: TaskView) => void;
}

/**
 * Right slide-over with the full task detail. Editing and deleting are
 * delegated to the page so its list state and toasts stay the source of truth.
 */
export function TaskPanel({ task, users, onClose, onStatusChange, onEdit, onDelete }: TaskPanelProps) {
  const assignee = users.find((user) => user.id === task.assigneeId) ?? null;
  const overdue = isOverdue(task, new Date().toISOString().slice(0, 10));

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[75]" role="dialog" aria-modal="true" aria-label={`Task: ${task.title}`}>
      <div className="backdrop-in absolute inset-0 bg-black/70" onClick={onClose} />
      <aside className="panel-in absolute inset-y-0 right-0 flex w-[min(92vw,420px)] flex-col border-l border-line bg-panel shadow-modal">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <p className="flex min-w-0 items-center gap-2 text-xs font-medium uppercase tracking-[0.08em] text-ink-muted">
            <span
              aria-hidden
              className="h-[7px] w-[7px] shrink-0 rounded-full"
              style={{ backgroundColor: task.projectColor }}
            />
            <span className="truncate">{task.projectName}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close task panel"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-raise hover:text-ink"
          >
            <IconX className="h-[18px] w-[18px]" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <h2 className="text-xl font-semibold leading-snug tracking-[-0.02em] text-ink">
            {task.title}
          </h2>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <StatusBadge status={task.status} />
            <PriorityBadge priority={task.priority} />
          </div>

          <dl className="mt-6 space-y-3.5 border-y border-line py-5 text-[13px]">
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Assignee</dt>
              <dd className="flex items-center gap-2 text-ink-soft">
                {task.assigneeName ? (
                  <>
                    <Avatar name={task.assigneeName} color={assignee?.avatarColor} size={22} />
                    {task.assigneeName}
                  </>
                ) : (
                  "Unassigned"
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Due date</dt>
              <dd
                className={`flex items-center gap-1.5 tabular-nums ${
                  overdue ? "font-medium text-danger" : "text-ink-soft"
                }`}
              >
                <IconCalendar className="h-3.5 w-3.5" />
                {overdue ? "Overdue · " : ""}
                {formatDate(task.dueDate)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Created</dt>
              <dd className="flex items-center gap-1.5 tabular-nums text-ink-soft">
                <IconClock className="h-3.5 w-3.5 text-ink-faint" />
                {formatDate(task.createdAt.slice(0, 10))} · {timeAgo(task.createdAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-ink-faint">Updated</dt>
              <dd className="tabular-nums text-ink-soft">
                {formatDate(task.updatedAt.slice(0, 10))} · {timeAgo(task.updatedAt)}
              </dd>
            </div>
          </dl>

          <div className="mt-5">
            <h3 className="eyebrow">Description</h3>
            {task.description ? (
              <p className="mt-2 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">
                {task.description}
              </p>
            ) : (
              <p className="mt-2 text-[13px] text-ink-faint">No description yet.</p>
            )}
          </div>

          <CommentThread taskId={task.id} />

          <div className="mt-7">
            <h3 className="eyebrow">Move to</h3>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {TASK_STATUSES.map((status) => {
                const current = status === task.status;
                return (
                  <button
                    key={status}
                    type="button"
                    disabled={current}
                    onClick={() => onStatusChange(task, status)}
                    className={`flex items-center gap-2 rounded-md border px-3 py-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                      current
                        ? "cursor-default border-accent/40 bg-accent-dim text-ink"
                        : "border-line bg-raise text-ink-soft hover:bg-raise hover:text-ink"
                    }`}
                  >
                    <span
                      aria-hidden
                      className="h-[7px] w-[7px] rounded-full"
                      style={{ backgroundColor: STATUS_DOT[status] }}
                    />
                    {STATUS_LABELS[status]}
                    {current && <span className="ml-auto text-[11px] text-ink-faint">current</span>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex gap-2 border-t border-line px-5 py-4">
          <button type="button" className="btn-primary flex-1" onClick={() => onEdit(task)}>
            <IconPencil className="h-4 w-4" />
            Edit task
          </button>
          <button type="button" className="btn-danger" onClick={() => onDelete(task)}>
            <IconTrash className="h-4 w-4" />
            Delete
          </button>
        </div>
      </aside>
    </div>
  );
}


/**
 * Comment thread for one task. Loads from the API when the panel opens
 * (and when the task changes); posting appends the server's copy so the
 * author name/time always match what is stored.
 */
function CommentThread({ taskId }: { taskId: string }) {
  const toast = useToast();
  const [comments, setComments] = useState<CommentView[] | null>(null);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setComments(null);
    api
      .get<CommentView[]>(`/api/tasks/${taskId}/comments`)
      .then((list) => {
        if (!cancelled) setComments(list);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          toast("error", err.message);
          setComments([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [taskId, toast]);

  async function handlePost(event: FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || posting) return;
    setPosting(true);
    try {
      const created = await api.post<CommentView>(`/api/tasks/${taskId}/comments`, { body });
      setComments((current) => [...(current ?? []), created]);
      setDraft("");
      toast("success", "Comment posted");
    } catch (err) {
      toast("error", err instanceof Error ? err.message : "Could not post comment");
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="mt-7">
      <h3 className="eyebrow flex items-center gap-1.5">
        <IconMessage className="h-3.5 w-3.5" />
        Comments{comments !== null ? ` (${comments.length})` : ""}
      </h3>

      {comments === null ? (
        <div className="mt-3 animate-pulse space-y-3" aria-label="Loading comments">
          {[0, 1].map((index) => (
            <div key={index} className="flex gap-2.5">
              <div className="h-7 w-7 shrink-0 rounded-full bg-raise" />
              <div className="flex-1">
                <div className="h-3 w-28 rounded bg-raise" />
                <div className="mt-2 h-3 w-full rounded bg-raise" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="mt-2.5 text-[13px] text-ink-faint">
          No comments yet. Start the discussion below.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-4">
          {comments.map((comment) => (
            <li key={comment.id} className="flex gap-2.5">
              <Avatar name={comment.authorName} color={comment.authorColor} size={28} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
                  <span className="font-medium text-ink">{comment.authorName}</span>
                  <span className="text-xs text-ink-faint">{timeAgo(comment.createdAt)}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-relaxed text-ink-soft">
                  {comment.body}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handlePost} className="mt-4">
        <label className="sr-only" htmlFor={`comment-${taskId}`}>
          Add a comment
        </label>
        <textarea
          id={`comment-${taskId}`}
          className="input min-h-16 resize-y"
          placeholder="Write a comment…"
          value={draft}
          maxLength={1000}
          onChange={(event) => setDraft(event.target.value)}
        />
        <div className="mt-2 flex justify-end">
          <button
            type="submit"
            className="btn-primary"
            disabled={posting || draft.trim().length === 0}
          >
            {posting ? "Posting…" : "Post comment"}
          </button>
        </div>
      </form>
    </div>
  );
}
