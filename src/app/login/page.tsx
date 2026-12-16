"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo-account";
import { api, ApiClientError } from "@/lib/client";
import type { User } from "@/lib/types";

/**
 * Sign-in page. Same visual system as the app: near-black canvas,
 * flat panel, 1px borders, one lime accent — no gradients or glow.
 *
 * Demo credentials are pre-filled so an employer reviewing this job
 * demo signs in with a single click; they are also printed under the
 * form in case the fields get cleared.
 */
export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(DEMO_EMAIL);
  const [password, setPassword] = useState(DEMO_PASSWORD);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.post<User>("/api/auth/login", { email, password });
      // Return to the page middleware sent us from, if it is a safe
      // internal path; otherwise land on the dashboard.
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/") && !next.startsWith("//") ? next : "/");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof ApiClientError
          ? caught.message
          : "Sign-in failed. Please try again.",
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center px-4 py-10">
      <div className="fade-up w-full max-w-[360px]">
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden
            className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-accent text-lg font-bold tracking-[-0.02em] text-black"
          >
            F
          </span>
          <span className="mt-3 text-sm font-semibold tracking-[-0.02em] text-ink">
            FlowForge
          </span>
        </div>

        <h1 className="mt-7 text-center text-xl font-semibold leading-[1.2] tracking-[-0.03em] text-ink">
          Sign in
        </h1>
        <p className="mt-1.5 text-center text-[13px] leading-relaxed text-ink-muted">
          Team project &amp; task management. Use the demo account below —
          it is pre-filled for you.
        </p>

        <form
          onSubmit={onSubmit}
          className="card mt-6 flex flex-col gap-3.5 p-5"
          noValidate
        >
          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className="input"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="password" className="label">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-[13px] text-danger"
            >
              {error}
            </p>
          )}

          <button type="submit" className="btn-primary h-9 w-full" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>

          <p className="border-t border-line pt-3 text-xs leading-relaxed text-ink-faint">
            Demo account:{" "}
            <span className="font-medium text-ink-muted">{DEMO_EMAIL}</span>
            {" · "}
            <span className="font-medium text-ink-muted">{DEMO_PASSWORD}</span>
          </p>
        </form>

        <p className="mt-6 text-center text-xs text-ink-faint">
          Built by <span className="font-medium text-ink-muted">Md. Shohrab Hossain</span>
          {" · "}INFINISOFT TECHNOLOGY{" · "}
          <a
            href="https://infinisoftech.com"
            target="_blank"
            rel="noreferrer"
            className="transition-colors duration-150 hover:text-accent"
          >
            infinisoftech.com
          </a>
        </p>
      </div>
    </div>
  );
}
