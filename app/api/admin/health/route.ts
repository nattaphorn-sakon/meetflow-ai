import { jsonSuccess } from "@/lib/api-response";
import { requireAdmin, routeHandler } from "@/lib/http";
import { pingAdminHealth } from "@/services/admin.service";

export async function GET() {
  return routeHandler(async () => {
    await requireAdmin();
    return jsonSuccess(await pingAdminHealth());
  });
}
