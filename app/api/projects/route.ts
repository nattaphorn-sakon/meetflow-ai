import { jsonSuccess } from "@/lib/api-response";
import {
  parseBody,
  parseOptionalPositiveInt,
  readJson,
  requireAuth,
  routeHandler,
} from "@/lib/http";
import { createProjectSchema } from "@/lib/validation";
import { createProject, listProjectsForUser } from "@/services/project.service";
import { assertWorkspaceAccess } from "@/services/workspace.service";

export async function GET(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const workspaceId = parseOptionalPositiveInt(
      new URL(request.url).searchParams.get("workspace_id")
    );
    if (!workspaceId) {
      return jsonSuccess([]);
    }
    await assertWorkspaceAccess(workspaceId, user.user_id);
    return jsonSuccess(await listProjectsForUser(user.user_id, workspaceId));
  });
}

export async function POST(request: Request) {
  return routeHandler(async () => {
    const user = await requireAuth();
    const body = parseBody(createProjectSchema, await readJson(request));
    return jsonSuccess(await createProject(user.user_id, body), 201);
  });
}
