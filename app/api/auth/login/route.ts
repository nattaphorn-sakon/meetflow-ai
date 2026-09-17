import { jsonSuccess } from "@/lib/api-response";
import { setAuthCookie, signAuthToken, toPublicUser } from "@/lib/auth";
import { parseBody, readJson, routeHandler } from "@/lib/http";
import { loginSchema } from "@/lib/validation";
import { authenticateUser } from "@/services/auth.service";
import { getSystemSettings } from "@/services/system-settings.service";

export async function POST(request: Request) {
  return routeHandler(async () => {
    const body = parseBody(loginSchema, await readJson(request));
    const [user, settings] = await Promise.all([
      authenticateUser(body),
      getSystemSettings(),
    ]);
    const token = signAuthToken(user, body.remember, settings.sessionTimeoutHours);
    await setAuthCookie(token, body.remember);
    return jsonSuccess(toPublicUser(user));
  });
}
