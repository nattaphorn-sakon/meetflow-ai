import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { attachmentSchema } from "@/lib/validation";
import {
  createAttachment,
  listAttachments,
} from "@/services/attachment.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const params = new URL(request.url).searchParams;
    const relatedId = Number(params.get("related_id") ?? "");
    return jsonSuccess(
      await listAttachments(user.user_id, {
        related_type: params.get("related_type") ?? undefined,
        related_id:
          Number.isInteger(relatedId) && relatedId > 0 ? relatedId : undefined,
      })
    );
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(attachmentSchema, await readJson(request));
    return jsonSuccess(await createAttachment(user.user_id, body), 201);
  });
}
