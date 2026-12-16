import { repo } from "@/lib/store";
import { ok } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET /api/users — team members (for assignee pickers). */
export async function GET() {
  return ok(await repo.listUsers());
}
