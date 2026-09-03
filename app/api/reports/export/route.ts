import { NextResponse } from "next/server";

import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { exportReportSchema } from "@/lib/validation";
import { exportReport } from "@/services/report-export.service";

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(exportReportSchema, await readJson(request));
    const { buffer, fileName } = await exportReport(user, body);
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
