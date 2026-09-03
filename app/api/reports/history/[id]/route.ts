import { NextResponse } from "next/server";

import { parseIdParam, requireAuth, routeHandler } from "@/lib/http";
import { rerunReportExport } from "@/services/report-export.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const exportId = parseIdParam((await context.params).id, "report id");
    const { buffer, fileName } = await rerunReportExport(user, exportId);
    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  });
}
