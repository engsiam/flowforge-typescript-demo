"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { PRIORITY_LABELS, STATUS_LABELS } from "@/lib/logic";
import type { TaskPriority, TaskStatus } from "@/lib/types";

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
      <div className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-[min(92vw,360px)] flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={`toast-in pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm shadow-card backdrop-blur ${
              toast.kind === "success"
                ? "border-accent-400/40 bg-ink-800/95 text-teal-50"
                : "border-rose-400/40 bg-ink-800/95 text-rose-50"
            }`}
          >
            <span
              aria-hidden
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                toast.kind === "success" ? "bg-accent-500 text-white" : "bg-rose-500 text-white"
              }`}
            >
              {toast.kind === "success" ? "✓" : "!"}
            </span>
            <span className="leading-snug">{toast.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* ----------------------------------------------------------------- Badges */

const STATUS_STYLES: Record<TaskStatus, string> = {
  todo: "bg-slate-400/15 text-slate-300",
  in_progress: "bg-sky-400/15 text-sky-300",
  in_review: "bg-violet-400/15 text-violet-300",
  done: "bg-emerald-400/15 text-emerald-300",
};

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "bg-slate-400/15 text-slate-400",
  medium: "bg-amber-400/15 text-amber-300",
  high: "bg-orange-400/15 text-orange-300",
  urgent: "bg-rose-400/15 text-rose-300",
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  return <span className={`badge ${STATUS_STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return <span className={`badge ${PRIORITY_STYLES[priority]}`}>{PRIORITY_LABELS[priority]}</span>;
}

/* --------------------------------------------------------------- Progress */

export function ProgressBar({ value, color = "#14b8a6" }: { value: number; color?: string }) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-white/10"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${clamped}%`, background: `linear-gradient(90deg, ${color}, #8b5cf6)` }}
      />
    </div>
  );
}

/* ----------------------------------------------------------------- Avatar */

export function Avatar({ name, color, size = 28 }: { name: string; color: string; size?: number }) {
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
      className="inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white ring-2 ring-ink-900"
      style={{ width: size, height: size, backgroundColor: color, fontSize: size * 0.38 }}
    >
      {label}
    </span>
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
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/65 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="fade-up max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-ink-850 p-6 shadow-card sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold tracking-tight">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            ✕
          </button>
        </div>
        {children}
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
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-500/25 to-violet2/25 text-2xl">
        ◌
      </div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-400">{message}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function LoadingGrid({ cards = 4 }: { cards?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading">
      {Array.from({ length: cards }).map((_, index) => (
        <div key={index} className="card animate-pulse p-5">
          <div className="h-3 w-24 rounded bg-white/10" />
          <div className="mt-4 h-8 w-16 rounded bg-white/10" />
          <div className="mt-3 h-3 w-32 rounded bg-white/5" />
        </div>
      ))}
    </div>
  );
}
