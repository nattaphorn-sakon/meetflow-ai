import { z } from "zod";

import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAdmin, routeHandler } from "@/lib/http";
import {
  getSystemSettings,
  saveSystemSettings,
} from "@/services/system-settings.service";

const settingsSchema = z.object({
  allowRegistration: z.boolean().optional(),
  maintenanceMode: z.boolean().optional(),
  sessionTimeoutHours: z.union([z.literal(8), z.literal(24), z.literal(72)]).optional(),
  require2FA: z.boolean().optional(),
  passwordMinLength: z.union([z.literal(6), z.literal(8), z.literal(12)]).optional(),
  maxLoginAttempts: z.union([z.literal(3), z.literal(5), z.literal(10)]).optional(),
  aiSummaryProcessing: z.boolean().optional(),
  speechToTextEngine: z.string().trim().min(1).optional(),
  maxMeetingAudioMinutes: z.union([z.literal(60), z.literal(120), z.literal(180)]).optional(),
  emailNotifications: z.boolean().optional(),
  systemHealthAlerts: z.boolean().optional(),
});

export async function GET() {
  return routeHandler(async () => {
    await requireAdmin();
    return jsonSuccess(await getSystemSettings());
  });
}

export async function PUT(request: Request) {
  return routeHandler(async () => {
    await requireAdmin();
    const patch = parseBody(settingsSchema, await readJson(request));
    return jsonSuccess(await saveSystemSettings(patch));
  });
}
