import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { ok, unauthorized } from "@/lib/http";

/**
 * GET /api/auth/me — the signed-in user, from the session cookie.
 * The sidebar uses this to show who is signed in; middleware already
 * blocks unauthenticated API calls, this is defence in depth.
 */
export async function GET() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await verifySessionToken(token);
  if (!user) return unauthorized();
  return ok(user);
}
