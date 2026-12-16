import { repo } from "@/lib/store";
import { ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/activity?limit=50 — newest-first activity log. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawLimit = Number(searchParams.get("limit") ?? "50");
  const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(rawLimit, 1), 200) : 50;
  return ok(await repo.listActivity(limit));
}
