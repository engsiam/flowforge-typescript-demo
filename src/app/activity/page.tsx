"use client";

import { useEffect, useState } from "react";
import { api, timeAgo } from "@/lib/client";
import type { ActivityAction, ActivityEntry } from "@/lib/types";
import { EmptyState, PageHeader, useToast } from "@/components/ui";

/** Dot colour by what happened — created is lime, deleted is danger. */
const ACTION_DOT: Record<ActivityAction, string> = {
  "project.created": "#B4F224",
  "project.updated": "#8A8F98",
  "project.deleted": "#F97066",
  "task.created": "#B4F224",
  "task.updated": "#8A8F98",
  "task.deleted": "#F97066",
  "task.status_changed": "#4CC2FF",
  "task.commented": "#A78BFA",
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
      <PageHeader
        eyebrow="History"
        title="Activity"
        description="A record of everything that changed in the workspace, newest first."
      />

      <div className="mt-6">
        {entries === null ? (
          <div className="card animate-pulse p-6" aria-label="Loading activity">
            <div className="space-y-4">
              {[0, 1, 2, 3, 4].map((index) => (
                <div key={index} className="h-10 rounded-md bg-raise" />
              ))}
            </div>
          </div>
        ) : entries.length === 0 ? (
          <EmptyState
            title="No activity yet"
            message="Create a project or move a task on the board — it will show up here."
          />
        ) : (
          <section
            className="overflow-hidden rounded-lg border border-line bg-panel shadow-panel"
            aria-label="Activity entries"
          >
            <ul className="divide-y divide-line">
              {entries.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-baseline gap-3 px-5 py-3.5 transition-colors duration-150 hover:bg-raise"
                >
                  <span
                    aria-hidden
                    className="h-[7px] w-[7px] shrink-0 translate-y-[-1px] rounded-full"
                    style={{ backgroundColor: ACTION_DOT[entry.action] }}
                  />
                  <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink-soft">{entry.message}</p>
                  <p className="shrink-0 text-xs tabular-nums text-ink-faint">
                    {new Date(entry.createdAt).toLocaleString("en-GB", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    · {timeAgo(entry.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
