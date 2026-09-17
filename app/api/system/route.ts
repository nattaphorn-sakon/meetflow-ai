import { jsonSuccess } from "@/lib/api-response";
import { routeHandler } from "@/lib/http";
import { getSystemSettings } from "@/services/system-settings.service";

export async function GET() {
  return routeHandler(async () => {
    const settings = await getSystemSettings();
    return jsonSuccess({
      allowRegistration: settings.allowRegistration,
      maintenanceMode: settings.maintenanceMode,
      passwordMinLength: settings.passwordMinLength,
    });
  });
}
