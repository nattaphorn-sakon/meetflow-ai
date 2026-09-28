import { z } from "zod";

import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, routeHandler } from "@/lib/http";
import { resetPasswordWithToken } from "@/services/password-reset.service";

const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "This reset link is invalid or has expired."),
  password: z.string().min(1, "Password is required."),
});

export async function POST(request: Request) {
  return routeHandler(async () => {
    const body = parseBody(resetPasswordSchema, await readJson(request));
    await resetPasswordWithToken(body.token, body.password);
    return jsonSuccess({ updated: true });
  });
}
