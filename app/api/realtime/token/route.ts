import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { signUserRealtimeToken } from "@/lib/signaling-token";

export async function POST() {
  return routeHandler(async () => {
    const user = await requireAuth();
    return jsonSuccess({ token: signUserRealtimeToken(user.user_id) });
  });
}
