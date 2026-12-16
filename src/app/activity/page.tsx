"use client";

import { useEffect, useState } from "react";
import { api, timeAgo } from "@/lib/client";
import type { ActivityEntry } from "@/lib/types";
import { EmptyState, useToast } from "@/components/ui";

const ACTION_ICON: Record<ActivityEntry["action"], string> = {
  "project.created": "▤",
  "project.updated": "✎",
  "project.deleted": "✕",
  "task.created": "+",
  "task.updated": "✎",
  "task.deleted": "✕",
  "task.status_changed": "⇄",
};

export default function ActivityPage() {
  const toast = useToast();
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);

  useEffect(() => {
    api
      .get<ActivityEntry[]>("/api/activity?limit=100")
      .then(setEntries)
      .catch((err: Error) => {
        toast("error", err.message);
        setEntries([]);
      });
  }, [toast]);

  return (
    <div className="fade-up">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent-300">Audit trail</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">Activity log</h1>
      <p className="mt-2 max-w-xl text-sm text-slate-400">
        Every create, update, delete and board move is recorded server-side and served by{" "}
        <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-accent-300">GET /api/activity</code>.
      </p>

      <div className="mt-6">
        {entries === null ? (
          <div className="card animate-pulse p-6" aria-label="Loading activity">
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="h-10 rounded-xl bg-white/5" />
              ))}
            </div>
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="No activity yet"
            message="Create a project or move a task on the board — it will show up here instantly."
          />
        ) : (
          <section className="card p-2 sm:p-3" aria-label="Activity entries">
            <ul className="divide-y divide-white/5">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3.5 px-3 py-3.5">
                  <span
                    aria-hidden
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-accent-500/25 to-violet2/25 text-sm font-bold text-accent-300"
                  >
                    {ACTION_ICON[entry.action]}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug text-slate-200">{entry.message}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <code>{entry.action}</code> · {timeAgo(entry.createdAt)} ·{" "}
                      {new Date(entry.createdAt).toLocaleString("en-GB", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
