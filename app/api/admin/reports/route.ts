import { jsonSuccess } from "@/lib/api-response";
import { requireAdmin, routeHandler } from "@/lib/http";
import { getAdminReportSummary } from "@/services/admin-report.service";

export async function GET() {
  return routeHandler(async () => {
    await requireAdmin();
    return jsonSuccess(await getAdminReportSummary());
  });
}
