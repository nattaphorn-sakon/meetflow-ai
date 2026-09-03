import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { listIncomingCalls } from "@/services/meeting-call.service";

export async function GET() {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess(await listIncomingCalls(user.user_id));
  });
}
