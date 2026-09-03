import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { listReportHistory } from "@/services/report-export.service";

export async function GET() {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(await listReportHistory(user.user_id));
  });
}
