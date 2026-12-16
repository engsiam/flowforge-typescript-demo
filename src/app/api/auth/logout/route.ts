import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { ok } from "@/lib/http";

/**
 * POST /api/auth/logout — clear the session cookie.
 * Stateless JWTs cannot be revoked server-side, so logout drops the
 * cookie; the short-ish 7-day expiry bounds any copied token.
 */
export async function POST() {
  const response = ok({ signedOut: true });
  response.cookies.set(SESSION_COOKIE, "", sessionCookieOptions(0));
  return response;
}
