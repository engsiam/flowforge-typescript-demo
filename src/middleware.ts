import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";

/**
 * Route protection, in one place:
 *  - App pages redirect to /login (with ?next= so sign-in returns
 *    the user to where they were headed).
 *  - API routes return a 401 JSON envelope instead of a redirect,
 *    because fetch() callers cannot follow a login page.
 *  - /login and /api/auth/* stay public; everything else needs a
 *    valid session cookie.
 *
 * Verification here is signature + expiry only (Edge runtime, no
 * database hit per request). That is the standard stateless-JWT
 * trade-off and is fine for this demo's threat model.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isPublic =
    pathname === "/login" || pathname.startsWith("/api/auth/");

  if (isPublic) {
    // Already signed in? Skip the login form entirely.
    if (pathname === "/login") {
      const user = await verifySessionToken(
        request.cookies.get(SESSION_COOKIE)?.value,
      );
      if (user) {
        return NextResponse.redirect(new URL("/", request.url));
      }
    }
    return NextResponse.next();
  }

  const user = await verifySessionToken(
    request.cookies.get(SESSION_COOKIE)?.value,
  );
  if (user) return NextResponse.next();

  if (isApi) {
    return NextResponse.json(
      {
        error: {
          code: "UNAUTHORIZED",
          message: "You must be signed in",
        },
      },
      { status: 401 },
    );
  }

  const loginUrl = new URL("/login", request.url);
  if (pathname !== "/") {
    loginUrl.searchParams.set("next", pathname);
  }
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Run on pages and API routes, but not Next internals or static
  // files (favicon, images) — those carry no protected data.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)"],
};
