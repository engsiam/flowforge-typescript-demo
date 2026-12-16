import { updateTaskSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { fail, notFound, ok, parseBody } from "@/lib/http";
import type { Project, Task, TaskView, User } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

function toView(task: Task, projects: Project[], users: User[]): TaskView {
  const project = projects.find((item) => item.id === task.projectId);
  const assignee = users.find((user) => user.id === task.assigneeId);
  return {
    ...task,
    projectName: project?.name ?? "Unknown project",
    projectColor: project?.color ?? "#64748b",
    assigneeName: assignee?.name ?? null,
  };
}

async function view(task: Task): Promise<TaskView> {
  const [projects, users] = await Promise.all([repo.listProjects(), repo.listUsers()]);
  return toView(task, projects, users);
}

/** GET /api/tasks/[id] */
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  const task = await repo.getTask(id);
  if (!task) return notFound("Task");
  return ok(await view(task));
}

/** PATCH /api/tasks/[id] — partial update incl. status moves from the board. */
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params;
  if (!(await repo.getTask(id))) return notFound("Task");
  const parsed = await parseBody(request, (value) => updateTaskSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  if (parsed.value.projectId && !(await repo.getProject(parsed.value.projectId))) {
    return fail("VALIDATION_ERROR", "Project does not exist", 422, [
      { path: "projectId", message: "Project does not exist" },
    ]);
  }
  if (
    parsed.value.assigneeId &&
    !(await repo.listUsers()).some((user) => user.id === parsed.value.assigneeId)
  ) {
    return fail("VALIDATION_ERROR", "Assignee does not exist", 422, [
      { path: "assigneeId", message: "Assignee does not exist" },
    ]);
  }
  const updated = await repo.updateTask(id, parsed.value);
  if (!updated) return notFound("Task");
  return ok(await view(updated));
}

/** DELETE /api/tasks/[id] */
export async function DELETE(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!(await repo.deleteTask(id))) return notFound("Task");
  return ok({ id, deleted: true });
}
