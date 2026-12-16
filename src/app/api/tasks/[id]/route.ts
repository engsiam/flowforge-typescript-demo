import { updateTaskSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { fail, notFound, ok, parseBody } from "@/lib/http";
import type { Task, TaskView } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

function toView(task: Task): TaskView {
  const project = repo.getProject(task.projectId);
  const assignee = repo.listUsers().find((user) => user.id === task.assigneeId);
  return {
    ...task,
    projectName: project?.name ?? "Unknown project",
    projectColor: project?.color ?? "#64748b",
    assigneeName: assignee?.name ?? null,
  };
}

/** GET /api/tasks/[id] */
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const task = repo.getTask(id);
  if (!task) return notFound("Task");
  return ok(toView(task));
}

/** PATCH /api/tasks/[id] — partial update incl. status moves from the board. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!repo.getTask(id)) return notFound("Task");
  const parsed = await parseBody(request, (value) => updateTaskSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  if (parsed.value.projectId && !repo.getProject(parsed.value.projectId)) {
    return fail("VALIDATION_ERROR", "Project does not exist", 422, [
      { path: "projectId", message: "Project does not exist" },
    ]);
  }
  const updated = repo.updateTask(id, parsed.value);
  if (!updated) return notFound("Task");
  return ok(toView(updated));
}

/** DELETE /api/tasks/[id] */
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!repo.deleteTask(id)) return notFound("Task");
  return ok({ id, deleted: true });
}
