"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
} from "react";
import { api } from "@/lib/client";
import { STATUS_LABELS } from "@/lib/logic";
import type { ProjectWithStats, TaskView } from "@/lib/types";
import { STATUS_DOT } from "./ui";
import {
  IconActivity,
  IconCheckSquare,
  IconColumns,
  IconDashboard,
  IconFolder,
  IconPlus,
  IconSearch,
} from "./icons";

interface PaletteItem {
  id: string;
  group: "Actions" | "Projects" | "Tasks";
  label: string;
  hint?: string;
  icon?: ComponentType<{ className?: string }>;
  dot?: string;
  run: () => void;
}

const GROUP_ORDER: PaletteItem["group"][] = ["Actions", "Projects", "Tasks"];

/**
 * Cmd+K palette: jump to any page, project or task, or start creating.
 * Data is fetched fresh each time it opens so results are never stale.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState<ProjectWithStats[]>([]);
  const [tasks, setTasks] = useState<TaskView[]>([]);
  const [highlighted, setHighlighted] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setHighlighted(0);
    inputRef.current?.focus();
    Promise.all([
      api.get<ProjectWithStats[]>("/api/projects"),
      api.get<TaskView[]>("/api/tasks"),
    ])
      .then(([projectList, taskList]) => {
        setProjects(projectList);
        setTasks(taskList);
      })
      .catch(() => {
        // Actions still work without data; a toast here would be noise.
        setProjects([]);
        setTasks([]);
      });
  }, [open ]);

  const go = useCallback(
    (href: string) => {
      onClose();
      router.push(href);
    },
    [onClose, router],
  );

  const items = useMemo<PaletteItem[]>(() => {
    const actions: PaletteItem[] = [
      { id: "new-task", group: "Actions", label: "New task", icon: IconPlus, run: () => go("/tasks?new=1") },
      { id: "new-project", group: "Actions", label: "New project", icon: IconPlus, run: () => go("/projects?new=1") },
      { id: "go-dashboard", group: "Actions", label: "Go to Dashboard", icon: IconDashboard, run: () => go("/") },
      { id: "go-projects", group: "Actions", label: "Go to Projects", icon: IconFolder, run: () => go("/projects") },
      { id: "go-tasks", group: "Actions", label: "Go to Tasks", icon: IconCheckSquare, run: () => go("/tasks") },
      { id: "go-board", group: "Actions", label: "Go to Board", icon: IconColumns, run: () => go("/board") },
      { id: "go-activity", group: "Actions", label: "Go to Activity", icon: IconActivity, run: () => go("/activity") },
    ];
    const projectItems: PaletteItem[] = projects.map((project) => ({
      id: `project-${project.id}`,
      group: "Projects",
      label: project.name,
      hint: `${project.doneCount}/${project.taskCount} done`,
      dot: project.color,
      run: () => go(`/tasks?projectId=${project.id}`),
    }));
    const taskItems: PaletteItem[] = tasks.map((task) => ({
      id: `task-${task.id}`,
      group: "Tasks",
      label: task.title,
      hint: `${task.projectName} · ${STATUS_LABELS[task.status]}`,
      dot: STATUS_DOT[task.status],
      run: () => go(`/tasks?task=${task.id}`),
    }));

    const needle = query.trim().toLowerCase();
    const all = [...actions, ...projectItems, ...taskItems];
    if (!needle) return all;
    return all.filter((item) =>
      `${item.label} ${item.hint ?? ""}`.toLowerCase().includes(needle),
    );
  }, [go, projects, query, tasks]);

  // Keep the highlight inside the filtered list and scrolled into view.
  useEffect(() => {
    setHighlighted((current) => Math.min(current, Math.max(0, items.length - 1)));
  }, [items.length]);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${highlighted}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlighted]);

  if (!open) return null;

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      onClose();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlighted((current) => Math.min(current + 1, items.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((current) => Math.max(current - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      items[highlighted]?.run();
    }
  }

  let flatIndex = -1;

  return (
    <div
      className="backdrop-in fixed inset-0 z-[85] flex items-start justify-center bg-black/70 px-4 pt-[12vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onClick={onClose}
    >
      <div
        className="palette-in w-full max-w-xl overflow-hidden rounded-xl border border-line bg-raise shadow-modal"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line px-4">
          <IconSearch className="h-4 w-4 shrink-0 text-ink-faint" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setHighlighted(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search projects and tasks, or type an action…"
            aria-label="Search commands"
            className="w-full bg-transparent py-3.5 text-sm text-ink outline-none placeholder:text-ink-faint"
          />
          <span className="kbd shrink-0">esc</span>
        </div>

        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-[13px] text-ink-muted">
              No results for “{query}”.
            </p>
          ) : (
            GROUP_ORDER.map((group) => {
              const groupItems = items.filter((item) => item.group === group);
              if (groupItems.length === 0) return null;
              return (
                <div key={group} className="mb-1 last:mb-0">
                  <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                    {group}
                  </p>
                  {groupItems.map((item) => {
                    flatIndex += 1;
                    const index = flatIndex;
                    const Icon = item.icon;
                    const active = index === highlighted;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-index={index}
                        onMouseEnter={() => setHighlighted(index)}
                        onClick={item.run}
                        className={`flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-[13px] transition-colors duration-150 ${
                          active ? "bg-panel text-ink" : "text-ink-soft"
                        }`}
                      >
                        {Icon ? (
                          <Icon className={`h-4 w-4 shrink-0 ${active ? "text-accent" : "text-ink-faint"}`} />
                        ) : (
                          <span
                            aria-hidden
                            className="h-[7px] w-[7px] shrink-0 rounded-full"
                            style={{ backgroundColor: item.dot }}
                          />
                        )}
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {item.hint && (
                          <span className="shrink-0 text-xs text-ink-faint">{item.hint}</span>
                        )}
                        {active && <span className="kbd shrink-0">↵</span>}
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-ink-faint">
          <span className="flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> navigate
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">↵</span> open
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">esc</span> close
          </span>
        </div>
      </div>
    </div>
  );
}
