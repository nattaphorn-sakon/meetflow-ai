import { jsonSuccess } from "@/lib/api-response";
import { toPublicUser } from "@/lib/auth";
import { requireAuth, routeHandler } from "@/lib/http";
import { ensureUsersProfileColumns } from "@/lib/schema";

export async function GET() {
  return routeHandler(async () => {
    await ensureUsersProfileColumns();
    const user = await requireAuth();
    return jsonSuccess(toPublicUser(user));
  });
}
