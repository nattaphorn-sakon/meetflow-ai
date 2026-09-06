import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { heartbeatAppPresence } from "@/lib/app-presence";

export async function POST() {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(await heartbeatAppPresence(user.user_id));
  });
}
