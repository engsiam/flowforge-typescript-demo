import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { zodIssues } from "./schemas";
import type { ApiError } from "./types";

/** Consistent JSON responses + error envelope for every REST endpoint. */

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data }, { status });
}

export function fail(
  code: ApiError["error"]["code"],
  message: string,
  status: number,
  issues?: ApiError["error"]["issues"],
): NextResponse {
  const body: ApiError = { error: { code, message, ...(issues ? { issues } : {}) } };
  return NextResponse.json(body, { status });
}

export function unauthorized(message = "You must be signed in"): NextResponse {
  return fail("UNAUTHORIZED", message, 401);
}

export function notFound(resource: string): NextResponse {
  return fail("NOT_FOUND", `${resource} not found`, 404);
}

/** Parse + validate a JSON body; returns null (and sends 400/422) on failure. */
export async function parseBody<T>(
  request: Request,
  parse: (value: unknown) => T,
): Promise<{ value: T } | { response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { response: fail("BAD_REQUEST", "Request body must be valid JSON", 400) };
  }
  try {
    return { value: parse(raw) };
  } catch (error) {
    if (error instanceof ZodError) {
      return {
        response: fail("VALIDATION_ERROR", "Validation failed", 422, zodIssues(error)),
      };
    }
    throw error;
  }
}
