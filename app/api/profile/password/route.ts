import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { changePasswordSchema } from "@/lib/validation";
import { changeCurrentUserPassword } from "@/services/user.service";

export async function PATCH(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(changePasswordSchema, await readJson(request));
    await changeCurrentUserPassword(user, body);
    return jsonSuccess({ updated: true });
  });
}
