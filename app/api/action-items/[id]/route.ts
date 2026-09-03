import { jsonSuccess } from "@/lib/api-response";
import { HttpError, parseIdParam, readJson, requireAuth, routeHandler } from "@/lib/http";
import { getPool } from "@/lib/db";
import type { ResultSetHeader } from "mysql2";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    await requireAuth();
    const id = parseIdParam((await context.params).id, "action item id");
    const body = (await readJson(request)) as Record<string, unknown>;
    if (typeof body.text !== "string" || !body.text.trim()) {
      throw new HttpError(400, "Action item text is required.");
    }
    await getPool().execute<ResultSetHeader>(
      `UPDATE ai_action_items SET text = ? WHERE action_item_id = ?`,
      [body.text.trim(), id]
    );
    return jsonSuccess({ action_item_id: id, text: body.text.trim() });
  });
}
