"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/logic";
import type { TaskPriority, TaskStatus } from "@/lib/types";
import { IconCheck, IconTrash, IconX } from "./icons";

/* ------------------------------------------------------------------ Toast */

interface Toast {
  id: number;
  kind: "success" | "error";
  message: string;
}

const ToastContext = createContext<(kind: Toast["kind"], message: string) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const counter = useRef(0);

  const push = useCallback((kind: Toast["kind"], message: string) => {
    counter.current += 1;
    const id = counter.current;
    setToasts((current) => [...current.slice(-3), { id, kind, message }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-5 left-5 z-[90] flex w-[min(92vw,360px)] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="toast-in pointer-events-auto flex items-center gap-2.5 rounded-lg border border-line bg-raise px-3.5 py-2.5 text-[13px] font-medium text-ink shadow-modal"
          >
            <span
              aria-hidden
              className={`mt-0.5 shrink-0 ${toast.kind === "success" ? "text-accent" : "text-danger"}`}
            >
              {toast.kind === "success" ? (
                <IconCheck className="h-4 w-4" />
              ) : (
                <IconX className="h-4 w-4" />
              )}
            </span>
            <span className="leading-snug">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ------------------------------------------------------- Status / priority */

/** Meaning colours only — the lime accent is reserved for "done". */
export const STATUS_DOT: Record<TaskStatus, string> = {
  todo: "#62666D",
  in_progress: "#4CC2FF",
  in_review: "#A78BFA",
  done: "#B4F224",
};

export const PRIORITY_DOT: Record<TaskPriority, string> = {
  low: "#62666D",
  medium: "#8A8F98",
  high: "#FDB022",
  urgent: "#F97066",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className="inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-panel px-2 text-[11px] font-medium text-ink-soft">
      <span
        aria-hidden
        className="h-[7px] w-[7px] rounded-full"
        style={{ backgroundColor: STATUS_DOT[status] }}
      />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <span
      className={`inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-full border border-line bg-panel px-2 text-[11px] ${
        priority === "urgent" ? "font-medium text-danger" : "text-ink-muted"
      }`}
    >
      <span
        aria-hidden
        className="h-[7px] w-[7px] rounded-full"
        style={{ backgroundColor: PRIORITY_DOT[priority] }}
      />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

/* --------------------------------------------------------------- Progress */

export function ProgressBar({ value }: { value: number; color?: string }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className="h-1 w-full overflow-hidden rounded-full"
      style={{ backgroundColor: "rgb(var(--c-line) / 0.09)" }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full bg-accent transition-all duration-500"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

/* ----------------------------------------------------------------- Avatar */

export function Avatar({
  name,
  color,
  size = 28,
}: {
  name: string;
  color?: string;
  size?: number;
}) {
  const label = name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      title={name}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-raise font-semibold text-ink-soft ring-1 ring-inset ring-line"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        // A member's own colour tints the chip; it never fills it solid.
        ...(color ? { backgroundColor: `${color}26`, color } : {}),
      }}
    >
      {label}
    </span>
  );
}

export function AvatarStack({
  people,
  size = 26,
}: {
  people: { name: string; color?: string }[];
  size?: number;
}) {
  return (
    <span className="inline-flex -space-x-1.5">
      {people.map((person) => (
        <span key={person.name} className="rounded-full ring-2 ring-panel">
          <Avatar name={person.name} color={person.color} size={size} />
        </span>
      ))}
    </span>
  );
}

/* ------------------------------------------------------------ Page header */

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 pb-5">
      <div className="min-w-0">
        <p className="eyebrow flex items-center gap-1.5">
          <span>FlowForge</span>
          <span aria-hidden className="text-ink-faint/60">/</span>
          <span className="text-ink-muted">{eyebrow}</span>
        </p>
        <h1 className="page-title mt-1.5">{title}</h1>
        <p className="mt-1 max-w-xl text-[13px] leading-relaxed text-ink-muted">{description}</p>
      </div>
      {children && <div className="flex shrink-0 items-center gap-2 pt-1">{children}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Modal */

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="backdrop-in fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="fade-up max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-line bg-panel p-5 shadow-modal sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold tracking-[-0.02em]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="icon-btn"
          >
            <IconX className="h-[18px] w-[18px]" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Confirm dialog */

/**
 * Premium replacement for window.confirm on destructive actions.
 *
 * Why custom: the native dialog breaks the product's look and cannot show
 * the consequence (what else gets deleted) or a loading state. Cancel is
 * focused first so an accidental Enter never deletes anything; Esc and
 * backdrop clicks cancel, but not while the delete is in flight.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel = "Delete",
  busy = false,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Remember where focus was so closing returns the user to their place.
    const previouslyFocused = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    return () => previouslyFocused?.focus?.();
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onCancel();
        return;
      }
      // Keep Tab inside the dialog — it is modal, so focus must not escape
      // to the page behind it.
      if (event.key === "Tab") {
        const buttons = [cancelRef.current, confirmRef.current].filter(
          (button): button is HTMLButtonElement => button !== null && !button.disabled,
        );
        if (buttons.length === 0) return;
        const first = buttons[0]!;
        const last = buttons[buttons.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onCancel]);

  return (
    <div
      className="backdrop-in fixed inset-0 z-[95] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-6"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        className="fade-up w-full max-w-md rounded-t-2xl border border-line bg-panel p-5 shadow-modal sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <span
            aria-hidden
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-danger/25 bg-danger/10 text-danger"
          >
            <IconTrash className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h2
              id="confirm-dialog-title"
              className="text-[15px] font-semibold tracking-[-0.02em] text-ink"
            >
              {title}
            </h2>
            <p
              id="confirm-dialog-description"
              className="mt-1.5 text-[13px] leading-relaxed text-ink-muted"
            >
              {description}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            className="btn-ghost"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md bg-danger px-3 text-[13px] font-medium text-black transition duration-150 hover:bg-[#FA8A80] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {busy ? (
              <>
                <span
                  aria-hidden
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black/30 border-t-black"
                />
                Deleting…
              </>
            ) : (
              confirmLabel
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ Empty state */

export function EmptyState({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-16 text-center">
      <h3 className="text-sm font-semibold tracking-[-0.02em]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-muted">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function LoadingGrid({ cards = 4 }: { cards?: number }) {
  return (
    <div
      className="card grid animate-pulse grid-cols-2 lg:grid-cols-4"
      aria-label="Loading"
    >
      {Array.from({ length: cards }).map((_, index) => (
        <div key={index} className="p-5">
          <div className="h-3 w-24 rounded bg-raise" />
          <div className="mt-4 h-8 w-14 rounded bg-raise" />
          <div className="mt-3 h-3 w-20 rounded bg-raise" />
        </div>
      ))}
    </div>
  );
}
