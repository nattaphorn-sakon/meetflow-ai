import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseIdParam,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { addMemberSchema } from "@/lib/validation";
import {
  addProjectMember,
  assertProjectAccess,
  listProjectMembers,
} from "@/services/project.service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const projectId = parseIdParam((await context.params).id, "project id");
    await assertProjectAccess(projectId, user.user_id);
    return jsonSuccess(await listProjectMembers(projectId));
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const projectId = parseIdParam((await context.params).id, "project id");
    const body = parseBody(addMemberSchema, await readJson(request));
    return jsonSuccess(
      await addProjectMember(projectId, user.user_id, body.user_id),
      201
    );
  });
}
