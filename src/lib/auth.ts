import { SignJWT, jwtVerify } from "jose";
import type { User } from "./types";

/**
 * Authentication primitives: signed session tokens (JWT via jose).
 *
 * This module is imported by Edge middleware, so it must stay free of
 * Node-only APIs. Password hashing lives in src/lib/password.ts, which
 * only API route handlers (Node runtime) import.
 *
 * The session is a JWT in an httpOnly cookie: JavaScript in the browser
 * can never read it, so an XSS bug cannot steal the session. The token
 * carries only the public user profile — never the password hash.
 */

export const SESSION_COOKIE = "flowforge_session";

/** Session lifetime: 7 days, refreshed on every login. */
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

/**
 * Signing secret. Production MUST set AUTH_SECRET (see .env.example);
 * the fallback exists only so local development and tests work with
 * zero setup, and is intentionally obvious in code review.
 */
function secretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET?.trim();
  return new TextEncoder().encode(
    secret && secret.length > 0 ? secret : "flowforge-dev-only-secret-change-in-production",
  );
}

/** Create a signed session token for a freshly authenticated user. */
export async function createSessionToken(user: User): Promise<string> {
  return new SignJWT({
    name: user.name,
    email: user.email,
    role: user.role,
    avatarColor: user.avatarColor,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

/**
 * Verify a session token and return the user it represents.
 * Returns null for missing, malformed, tampered or expired tokens —
 * callers treat null as "not signed in" and never see an exception.
 */
export async function verifySessionToken(
  token: string | undefined | null,
): Promise<User | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (
      typeof payload.sub !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      (payload.role !== "admin" && payload.role !== "member") ||
      typeof payload.avatarColor !== "string"
    ) {
      return null;
    }
    return {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
      avatarColor: payload.avatarColor,
    };
  } catch {
    return null;
  }
}

/** Cookie attributes shared by login (set) and logout (clear). */
export function sessionCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    // Secure cookies require HTTPS; allow plain http on localhost dev.
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}
