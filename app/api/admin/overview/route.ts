import { jsonSuccess } from "@/lib/api-response";
import { requireAdmin, routeHandler } from "@/lib/http";
import { getAdminOverview } from "@/services/admin.service";

export async function GET() {
  return routeHandler(async () => {
    await requireAdmin();
    return jsonSuccess(await getAdminOverview());
  });
}
