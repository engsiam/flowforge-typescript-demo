"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { api } from "@/lib/client";
import type { User } from "@/lib/types";
import { Avatar, Modal, ToastProvider } from "./ui";
import { CommandPalette } from "./command-palette";
import {
  IconActivity,
  IconCalendar,
  IconCheckSquare,
  IconChevronsLeft,
  IconChevronsRight,
  IconColumns,
  IconDashboard,
  IconFolder,
  IconLogout,
  IconMoon,
  IconSearch,
  IconSun,
} from "./icons";

const NAV: { href: string; label: string; icon: ComponentType<{ className?: string }> }[] = [
  { href: "/", label: "Dashboard", icon: IconDashboard },
  { href: "/projects", label: "Projects", icon: IconFolder },
  { href: "/tasks", label: "Tasks", icon: IconCheckSquare },
  { href: "/board", label: "Board", icon: IconColumns },
  { href: "/calendar", label: "Calendar", icon: IconCalendar },
  { href: "/activity", label: "Activity", icon: IconActivity },
];

const COLLAPSED_KEY = "flowforge:sidebar-collapsed";
const THEME_KEY = "flowforge:theme";

const SHORTCUTS: Array<{ keys: string; action: string }> = [
  { keys: "⌘K / Ctrl+K", action: "Open command palette" },
  { keys: "N", action: "New task" },
  { keys: "/", action: "Focus search" },
  { keys: "?", action: "Keyboard shortcuts" },
  { keys: "Esc", action: "Close dialog or panel" },
];

function LogoMark() {
  return (
    <span
      aria-hidden
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent text-[15px] font-bold tracking-[-0.02em] text-black"
    >
      F
    </span>
  );
}

function SearchButton({
  collapsed,
  onOpen,
}: {
  collapsed?: boolean;
  onOpen: () => void;
}) {
  if (collapsed) {
    return (
      <button
        type="button"
        onClick={onOpen}
        title="Search (Ctrl+K)"
        aria-label="Open command palette"
        className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-raise hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
      >
        <IconSearch className="h-[17px] w-[17px]" />
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="Open command palette"
      className="flex w-full items-center gap-2.5 rounded-md border border-line bg-panel px-3 py-2 text-[13px] text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <IconSearch className="h-4 w-4 shrink-0" />
      <span className="flex-1 text-left">Search…</span>
      <span className="flex items-center gap-1">
        <span className="kbd">⌘</span>
        <span className="kbd">K</span>
      </span>
    </button>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Restore the sidebar preference after mount (localStorage is client-only).
  useEffect(() => {
    setCollapsed(window.localStorage.getItem(COLLAPSED_KEY) === "1");
    // The layout script already applied the saved theme pre-paint;
    // mirror it into state so the toggle icon is correct.
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
  }, []);

  function toggleTheme() {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      if (next === "light") document.documentElement.dataset.theme = "light";
      else delete document.documentElement.dataset.theme;
      window.localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }

  // Who is signed in? Drives the sidebar identity + sign-out button.
  // Re-checked on navigation so login/logout reflect immediately.
  useEffect(() => {
    if (pathname === "/login") return;
    let cancelled = false;
    api
      .get<User>("/api/auth/me")
      .then((user) => {
        if (!cancelled) setCurrentUser(user);
      })
      .catch(() => {
        if (!cancelled) setCurrentUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  async function signOut() {
    await api.post("/api/auth/logout", {}).catch(() => undefined);
    setCurrentUser(null);
    router.replace("/login");
    router.refresh();
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen((current) => !current);
        return;
      }
      // Single-key shortcuts must never fire while typing, or with a
      // modifier held (browser/OS shortcuts win).
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (typing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        router.push("/tasks?new=1");
      } else if (event.key === "/") {
        event.preventDefault();
        const search = document.querySelector<HTMLInputElement>("[data-search-input]");
        if (search) search.focus();
        else {
          router.push("/tasks");
          // Focus once the tasks page has mounted its search box.
          window.setTimeout(
            () => document.querySelector<HTMLInputElement>("[data-search-input]")?.focus(),
            350,
          );
        }
      } else if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  function toggleCollapsed() {
    setCollapsed((current) => {
      window.localStorage.setItem(COLLAPSED_KEY, current ? "0" : "1");
      return !current;
    });
  }

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // The login page stands alone, without sidebar/topbar chrome.
  if (pathname === "/login") {
    return <ToastProvider>{children}</ToastProvider>;
  }

  return (
    <ToastProvider>
      <div className="flex min-h-screen w-full">
        {/* Sidebar (desktop) */}
        <aside
          className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-line bg-panel transition-[width] duration-200 lg:flex ${
            collapsed ? "w-16 px-3 py-5" : "w-60 px-4 py-5"
          }`}
        >
          <div className={`flex items-center ${collapsed ? "justify-center" : "gap-2.5 px-1"}`}>
            <Link href="/" className="flex items-center gap-2.5" title="FlowForge home">
              <LogoMark />
              {!collapsed && (
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
                  FlowForge
                </span>
              )}
            </Link>
            {!collapsed && (
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className="ml-auto flex h-7 w-7 items-center justify-center rounded-md text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink"
              >
                <IconChevronsLeft className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className={`mt-6 ${collapsed ? "flex justify-center" : ""}`}>
            <SearchButton collapsed={collapsed} onOpen={() => setPaletteOpen(true)} />
          </div>

          <nav className="mt-6 flex flex-col gap-0.5" aria-label="Primary">
            {NAV.map((item) => {
              const active = isActive(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex items-center rounded-md py-2 text-[13px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                    collapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
                  } ${
                    active
                      ? "bg-raise font-medium text-ink"
                      : "text-ink-muted hover:bg-raise hover:text-ink"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden
                      className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-accent"
                    />
                  )}
                  <Icon className={`h-[17px] w-[17px] shrink-0 ${active ? "text-accent" : ""}`} />
                  {!collapsed && item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto">
            <div className={`mb-3 flex ${collapsed ? "justify-center" : "px-1"}`}>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                className={`flex items-center gap-2.5 rounded-md py-2 text-[13px] text-ink-muted transition-colors duration-150 hover:bg-raise hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  collapsed ? "h-9 w-9 justify-center px-0" : "w-full px-2.5"
                }`}
              >
                {theme === "dark" ? (
                  <IconSun className="h-[17px] w-[17px] shrink-0" />
                ) : (
                  <IconMoon className="h-[17px] w-[17px] shrink-0" />
                )}
                {!collapsed && (theme === "dark" ? "Light theme" : "Dark theme")}
              </button>
            </div>
            {collapsed && (
              <button
                type="button"
                onClick={toggleCollapsed}
                title="Expand sidebar"
                aria-label="Expand sidebar"
                className="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-md text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink"
              >
                <IconChevronsRight className="h-4 w-4" />
              </button>
            )}
            <div
              className={`border-t border-line pt-4 ${collapsed ? "flex justify-center" : "px-1"}`}
            >
              {collapsed ? (
                <button
                  type="button"
                  onClick={signOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="flex h-9 w-9 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-raise hover:text-ink"
                >
                  <IconLogout className="h-[17px] w-[17px]" />
                </button>
              ) : (
                <>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={currentUser?.name ?? "Md. Shohrab Hossain"} size={30} />
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13px] font-medium text-ink">
                        {currentUser?.name ?? "Md. Shohrab Hossain"}
                      </p>
                      <p className="truncate text-xs text-ink-faint">
                        {currentUser?.email ?? "INFINISOFT TECHNOLOGY"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={signOut}
                      title="Sign out"
                      aria-label="Sign out"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
                    >
                      <IconLogout className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-3 flex flex-col gap-1 text-xs text-ink-faint">
                    <a
                      href="https://infinisoftech.com"
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors duration-150 hover:text-accent"
                    >
                      infinisoftech.com
                    </a>
                    <a
                      href="https://github.com/engsiam"
                      target="_blank"
                      rel="noreferrer"
                      className="transition-colors duration-150 hover:text-accent"
                    >
                      github.com/engsiam
                    </a>
                  </p>
                </>
              )}
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar (mobile / tablet) */}
          <header className="sticky top-0 z-40 border-b border-line bg-canvas px-4 py-3 lg:hidden">
            <div className="flex items-center gap-2.5">
              <Link href="/" className="flex items-center gap-2.5" title="FlowForge home">
                <LogoMark />
                <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">
                  FlowForge
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                aria-label="Open command palette"
                className="ml-auto flex items-center gap-2 rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink-muted"
              >
                <IconSearch className="h-3.5 w-3.5" />
                Search
                <span className="kbd">⌘K</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
                className="flex items-center rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink"
              >
                {theme === "dark" ? <IconSun className="h-3.5 w-3.5" /> : <IconMoon className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={signOut}
                title="Sign out"
                aria-label="Sign out"
                className="flex items-center rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs text-ink-faint transition-colors duration-150 hover:bg-raise hover:text-ink"
              >
                <IconLogout className="h-3.5 w-3.5" />
              </button>
            </div>
            <nav className="no-scrollbar mt-3 flex gap-1 overflow-x-auto pb-0.5" aria-label="Primary">
              {NAV.map((item) => {
                const active = isActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] transition-colors duration-150 ${
                      active
                        ? "bg-raise font-medium text-ink"
                        : "text-ink-muted hover:bg-raise hover:text-ink"
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${active ? "text-accent" : ""}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-8 sm:py-9">
            {children}
          </main>

          <footer className="border-t border-line px-4 py-5 text-[13px] text-ink-muted sm:px-8">
            <div className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-2">
              <p>
                FlowForge, built by{" "}
                <span className="font-medium text-ink-soft">Md. Shohrab Hossain</span> ·{" "}
                <a
                  href="https://infinisoftech.com"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-150 hover:text-accent"
                >
                  infinisoftech.com
                </a>{" "}
                ·{" "}
                <a
                  href="https://github.com/engsiam"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-150 hover:text-accent"
                >
                  github.com/engsiam
                </a>
              </p>
              <p className="text-xs">© {new Date().getFullYear()} INFINISOFT TECHNOLOGY</p>
            </div>
          </footer>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      {shortcutsOpen && (
        <Modal title="Keyboard shortcuts" onClose={() => setShortcutsOpen(false)}>
          <ul className="divide-y divide-line">
            {SHORTCUTS.map((shortcut) => (
              <li key={shortcut.keys} className="flex items-center justify-between gap-4 py-3">
                <span className="text-[13px] text-ink-soft">{shortcut.action}</span>
                <span className="kbd">{shortcut.keys}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs leading-relaxed text-ink-faint">
            Single-key shortcuts pause while you are typing in a form field.
          </p>
        </Modal>
      )}
    </ToastProvider>
  );
}
