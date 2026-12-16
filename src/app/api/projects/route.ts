import { withProjectStats } from "@/lib/logic";
import { createProjectSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { ok, parseBody } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/projects — list projects with computed task progress. */
export async function GET() {
  const [projects, tasks] = await Promise.all([repo.listProjects(), repo.listTasks()]);
  return ok(projects.map((project) => withProjectStats(project, tasks)));
}

/** POST /api/projects — create a project (zod-validated). */
export async function POST(request: Request) {
  const parsed = await parseBody(request, (value) => createProjectSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  const project = await repo.createProject(parsed.value);
  return ok(withProjectStats(project, await repo.listTasks()), 201);
}
