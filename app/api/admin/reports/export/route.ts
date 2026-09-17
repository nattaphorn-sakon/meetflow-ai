import { NextResponse } from "next/server";
import { z } from "zod";

import { parseBody, readJson, requireAdmin, routeHandler } from "@/lib/http";
import { exportAdminReport } from "@/services/admin-report.service";

const adminExportSchema = z.object({
  reportType: z.enum([
    "users",
    "meetings",
    "tasks",
    "workspaces",
    "projects",
    "summaries",
    "full",
  ]),
  dateRange: z
    .object({
      type: z.enum(["all", "this_month", "this_year", "custom"]),
      start: z.string().optional().nullable(),
      end: z.string().optional().nullable(),
    })
    .optional(),
});

export async function POST(request: Request) {
  return routeHandler(async () => {
    const admin = await requireAdmin();
    const body = parseBody(adminExportSchema, await readJson(request));
    const { buffer, fileName } = await exportAdminReport(admin, body);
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
