import { filterTasks } from "@/lib/logic";
import { createTaskSchema, taskQuerySchema, zodIssues } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { fail, ok, parseBody } from "@/lib/http";
import type { Project, Task, TaskView, User } from "@/lib/types";

export const dynamic = "force-dynamic";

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

/**
 * GET /api/tasks?search=&status=&priority=&projectId=&assigneeId=&sortBy=&sortDir=
 * Search, filter and sort are validated by zod, executed by pure logic.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = Object.fromEntries(searchParams.entries());
  const parsed = taskQuerySchema.safeParse(raw);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Invalid query parameters", 422, zodIssues(parsed.error));
  }
  const [allTasks, projects, users] = await Promise.all([
    repo.listTasks(),
    repo.listProjects(),
    repo.listUsers(),
  ]);
  const tasks = filterTasks(allTasks, parsed.data);
  return ok(tasks.map((task) => toView(task, projects, users)));
}

/** POST /api/tasks — create a task (zod-validated, FK-checked). */
export async function POST(request: Request) {
  const parsed = await parseBody(request, (value) => createTaskSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  if (!(await repo.getProject(parsed.value.projectId))) {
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
  const task = await repo.createTask(parsed.value);
  const [projects, users] = await Promise.all([repo.listProjects(), repo.listUsers()]);
  return ok(toView(task, projects, users), 201);
}
