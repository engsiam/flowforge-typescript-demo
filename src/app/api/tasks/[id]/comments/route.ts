import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth";
import { createCommentSchema } from "@/lib/schemas";
import { repo } from "@/lib/store";
import { notFound, ok, parseBody, unauthorized } from "@/lib/http";
import type { CommentView, TaskComment, User } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

function toView(comment: TaskComment, users: User[]): CommentView {
  const author = users.find((user) => user.id === comment.authorId);
  return {
    ...comment,
    authorName: author?.name ?? "Unknown user",
    authorColor: author?.avatarColor ?? "#8A8F98",
  };
}

/** GET /api/tasks/[id]/comments — comment thread, oldest first. */
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  if (!(await repo.getTask(id))) return notFound("Task");
  const [comments, users] = await Promise.all([repo.listComments(id), repo.listUsers()]);
  return ok(comments.map((comment) => toView(comment, users)));
}

/**
 * POST /api/tasks/[id]/comments — add a comment as the signed-in user.
 * The author comes from the session cookie, never from the request body,
 * so nobody can post under someone else's name.
 */
export async function POST(request: Request, { params }: Context) {
  const { id } = await params;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const user = await verifySessionToken(token);
  if (!user) return unauthorized();
  const parsed = await parseBody(request, (value) => createCommentSchema.parse(value));
  if ("response" in parsed) return parsed.response;
  const comment = await repo.createComment(id, user.id, parsed.value.body);
  if (!comment) return notFound("Task");
  const users = await repo.listUsers();
  return ok(toView(comment, users), 201);
}
