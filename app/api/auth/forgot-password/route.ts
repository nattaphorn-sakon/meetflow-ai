import { z } from "zod";

import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, routeHandler } from "@/lib/http";
import { emailSchema } from "@/lib/validation";
import { requestPasswordReset } from "@/services/password-reset.service";

const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export async function POST(request: Request) {
  return routeHandler(async () => {
    const body = parseBody(forgotPasswordSchema, await readJson(request));
    const result = await requestPasswordReset(body.email);
    return jsonSuccess(result);
  });
}
