import { jsonSuccess } from "@/lib/api-response";
import { requireAuth, routeHandler } from "@/lib/http";
import { snapshotLivePresence } from "@/lib/live-meeting-presence";

export async function GET() {
  return routeHandler(async () => {
    await requireAuth();
    const meetings = await snapshotLivePresence();
    return jsonSuccess({ meetings });
  });
}
