import { filterTasks } from "@/lib/logic";
import { createTaskSchema, taskQuerySchema, zodIssues } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { fail, ok, parseBody } from "@/lib/http";
import type { Task, TaskView } from "@/lib/types";

export const dynamic = "force-dynamic";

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

/**
 * GET /api/tasks?search=&status=&priority=&projectId=&assigneeId=&sortBy=&sortDir=
 * Search, filter and sort are validated by zod, executed by pure logic.
 */
export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = taskQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid query parameters", 422, zodIssues(parsed.error));
  }
  const tasks = filterTasks(repo.listTasks(), parsed.data);
  return ok(tasks.map(toView));
}

/** POST /api/tasks — create a task (zod-validated, FK-checked). */
export async function POST(request: Request) {
  const parsed = await parseBody(request, (value) => createTaskSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  if (!repo.getProject(parsed.value.projectId)) {
    return fail("VALIDATION_ERROR", "Project does not exist", 422, [
      { path: "projectId", message: "Project does not exist" },
    ]);
  }
  if (
    parsed.value.assigneeId &&
    !repo.listUsers().some((user) => user.id === parsed.value.assigneeId)
  ) {
    return fail("VALIDATION_ERROR", "Assignee does not exist", 422, [
      { path: "assigneeId", message: "Assignee does not exist" },
    ]);
  }
  return ok(toView(repo.createTask(parsed.value)), 201);
}
