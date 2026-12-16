import { withProjectStats } from "@/lib/logic";
import { updateProjectSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { notFound, ok, parseBody } from "@/lib/http";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

/** GET /api/projects/[id] */
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const project = repo.getProject(id);
  if (!project) return notFound("Project");
  return ok(withProjectStats(project, repo.listTasks()));
}

/** PATCH /api/projects/[id] — partial update (zod-validated). */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!repo.getProject(id)) return notFound("Project");
  const parsed = await parseBody(request, (value) => updateProjectSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  const updated = repo.updateProject(id, parsed.value);
  if (!updated) return notFound("Project");
  return ok(withProjectStats(updated, repo.listTasks()));
}

/** DELETE /api/projects/[id] — deletes the project and its tasks. */
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!repo.deleteProject(id)) return notFound("Project");
  return ok({ id, deleted: true });
}
