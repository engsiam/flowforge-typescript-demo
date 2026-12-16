import { computeStats } from "@/lib/logic";
import { repo } from "@/lib/store";
import { ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/stats — dashboard aggregates (counts, overdue, progress). */
export function GET() {
  return ok(computeStats(repo.listProjects(), repo.listTasks(), repo.listActivity(8)));
}
