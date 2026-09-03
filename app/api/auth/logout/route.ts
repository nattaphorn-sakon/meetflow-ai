import { jsonSuccess } from "@/lib/api-response";
import { clearAuthCookie } from "@/lib/auth";
import { routeHandler } from "@/lib/http";

export async function POST() {
  return routeHandler(async () => {
    await clearAuthCookie();
    return jsonSuccess({ message: "Signed out" });
  });
}
