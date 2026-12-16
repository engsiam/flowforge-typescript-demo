import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, sessionCookieOptions } from "@/lib/auth";
import { ok, parseBody, unauthorized } from "@/lib/http";
import { verifyPassword } from "@/lib/password";
import { loginSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import type { User } from "@/lib/types";

/**
 * POST /api/auth/login — credentials sign-in.
 *
 * On success the session JWT is set as an httpOnly cookie and the
 * public user profile is returned. Unknown email and wrong password
 * get the exact same 401 message, so the endpoint never reveals
 * which accounts exist.
 */
export async function POST(request: Request) {
  const parsed = await parseBody(request, (value) => loginSchema.parse(value));
  if ("response" in parsed) return parsed.response;

  const { email, password } = parsed.value;
  const account = await repo.findUserByEmail(email);
  const passwordMatches = account
    ? await verifyPassword(password, account.passwordHash)
    : false;

  if (!account || !passwordMatches) {
    return unauthorized("Invalid email or password");
  }

  // Strip the password hash before anything leaves the server.
  const { passwordHash: _passwordHash, ...user } = account;
  const response = ok<User>(user);
  response.cookies.set(
    SESSION_COOKIE,
    await createSessionToken(user),
    sessionCookieOptions(SESSION_MAX_AGE_SECONDS),
  );
  return response;
}
