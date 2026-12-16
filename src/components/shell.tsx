"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { ToastProvider } from "./ui";

const NAV = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/projects", label: "Projects", icon: "▤" },
  { href: "/tasks", label: "Tasks", icon: "✓" },
  { href: "/board", label: "Board", icon: "▥" },
  { href: "/activity", label: "Activity", icon: "◷" },
] as const;

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-accent-400 to-violet2 text-lg font-black text-white shadow-glow">
        F
      </span>
      <span className="leading-tight">
        <span className="block text-[17px] font-extrabold tracking-tight">
          Flow<span className="text-accent-300">Forge</span>
        </span>
        <span className="block text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
          Team Projects &amp; Tasks
        </span>
      </span>
    </Link>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ToastProvider>
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px]">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/10 bg-ink-950/60 px-5 py-6 backdrop-blur lg:flex">
          <Logo />
          <nav className="mt-10 flex flex-col gap-1.5" aria-label="Primary">
            {NAV.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-gradient-to-r from-accent-500/20 to-violet2/20 text-white ring-1 ring-accent-400/30"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                  }`}
                >
                  <span aria-hidden className="w-5 text-center text-base">
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl border border-white/10 bg-gradient-to-br from-accent-500/15 to-violet2/15 p-4">
            <p className="text-sm font-semibold">Full-stack TypeScript demo</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Next.js · React · Node.js REST API · Prisma/PostgreSQL schema · zod · vitest
            </p>
            <a
              href="https://github.com/engsiam"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-xs font-semibold text-accent-300 hover:text-accent-400"
            >
              github.com/engsiam →
            </a>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar (mobile / tablet) */}
          <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/75 px-4 py-3 backdrop-blur lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <Logo />
              <span className="badge bg-accent-500/15 text-accent-300">Live demo</span>
            </div>
            <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-1" aria-label="Primary">
              {NAV.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${
                      active ? "bg-accent-500 text-white" : "bg-white/5 text-slate-300"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">{children}</main>

          <footer className="border-t border-white/10 px-4 py-6 text-center text-[13px] leading-relaxed text-slate-400 sm:px-6">
            <p>
              <span className="font-semibold text-slate-200">FlowForge</span> — designed &amp; built by{" "}
              <span className="font-semibold text-slate-200">Md. Shohrab Hossain</span>,{" "}
              <a href="https://infinisoftech.com" target="_blank" rel="noreferrer" className="text-accent-300 hover:underline">
                INFINISOFT TECHNOLOGY
              </a>{" "}
              ·{" "}
              <a href="https://github.com/engsiam" target="_blank" rel="noreferrer" className="text-accent-300 hover:underline">
                github.com/engsiam
              </a>
            </p>
            <p className="mt-1 text-xs text-slate-500">
              © {new Date().getFullYear()} INFINISOFT TECHNOLOGY · Next.js + TypeScript + Node.js REST API
            </p>
          </footer>
        </div>
      </div>
    </ToastProvider>
  );
}
