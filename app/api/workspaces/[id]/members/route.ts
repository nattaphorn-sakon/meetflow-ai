import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { addMemberSchema } from "@/lib/validation";
import { inviteWorkspaceMember } from "@/services/workspace-invitation.service";
import { listWorkspaceMembers } from "@/services/workspace.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    return jsonSuccess(await listWorkspaceMembers(workspaceId, user.user_id));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseIdParam((await context.params).id, "workspace id");
    const body = parseBody(addMemberSchema, await readJson(request));
    const invitation = await inviteWorkspaceMember(
      workspaceId,
      user.user_id,
      body.user_id
    );
    return jsonSuccess({ invited: true, invitation }, 201);
  });
}
