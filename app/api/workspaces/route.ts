import { jsonSuccess } from "@/lib/api-response";
import { parseBody, readJson, requireAuth, routeHandler } from "@/lib/http";
import { createWorkspaceSchema } from "@/lib/validation";
import {
  createWorkspace,
  listWorkspacesForUser,
} from "@/services/workspace.service";

export async function GET() {
  return routeHandler(async () => {
    const user = await requireAuth();
    const data = await listWorkspacesForUser(user.user_id);
    return jsonSuccess(data);
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(createWorkspaceSchema, await readJson(request));
    const data = await createWorkspace(user.user_id, body);
    return jsonSuccess(data, 201);
  });
}
