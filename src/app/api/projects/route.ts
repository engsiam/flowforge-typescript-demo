import { withProjectStats } from "@/lib/logic";
import { createProjectSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { ok, parseBody } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/projects — list projects with computed task progress. */
export function GET() {
  const tasks = repo.listTasks();
  return ok(repo.listProjects().map((project) => withProjectStats(project, tasks)));
}

/** POST /api/projects — create a project (zod-validated). */
export async function POST(request: Request) {
  const parsed = await parseBody(request, (value) => createProjectSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  const project = repo.createProject(parsed.value);
  return ok(withProjectStats(project, repo.listTasks()), 201);
}
