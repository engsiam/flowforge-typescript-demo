import { computeStats } from "@/lib/logic";
import { repo } from "@/lib/store";
import { ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/stats — dashboard aggregates (counts, overdue, progress). */
export async function GET() {
  const [projects, tasks, activity] = await Promise.all([
    repo.listProjects(),
    repo.listTasks(),
    repo.listActivity(8),
  ]);
  return ok(computeStats(projects, tasks, activity));
}
