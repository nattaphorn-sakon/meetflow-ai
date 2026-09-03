import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { iceServersFromEnv } from "@/lib/ice-servers";

export async function GET() {
  return routeHandler(async () => {
    await requireAuth();
    return jsonSuccess({ iceServers: iceServersFromEnv() });
  });
}
