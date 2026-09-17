import { jsonSuccess } from "@/lib/api-response";
import { requireAdmin, routeHandler } from "@/lib/http";
import { listAdminUsers } from "@/services/admin.service";

export async function GET() {
  return routeHandler(async () => {
    await requireAdmin();
    const users = await listAdminUsers();
    return jsonSuccess({ users, total: users.length });
  });
}
