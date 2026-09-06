import type { RowDataPacket } from "mysql2";

import { getPool, type Queryable } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asNullableString,
  asString,
  ensureWorkspaceImageColumn,
  getColumns,
  insertRow,
  invalidateColumnCache,
  pickCol,
  type SqlParams,
} from "@/lib/schema";
import { NOTIFICATION_TYPES } from "@/lib/notification-types";
import { createNotification } from "@/services/notification.service";
import { assertUserExists } from "@/services/user.service";

export type WorkspaceRecord = {
  workspace_id: number;
  name: string;
  description: string;
  owner: string;
  member_count: number;
  project_count: number;
  member_role: string | null;
  image_url: string | null;
};

export type WorkspaceMemberRecord = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  member_role: string;
  status: string;
};

function normalizeRole(value: unknown): string {
  const role = asString(value, "member").toLowerCase();
  if (role === "owner") return "owner";
  if (role === "admin") return "admin";
  return "member";
}

async function nameColumn() {
  return (
    (await pickCol("workspaces", ["workspace_name", "name", "title"])) ??
    "workspace_name"
  );
}

export async function ensureWorkspaceOwnerColumn() {
  const cols = await getColumns("workspaces");
  if (!cols.has("owner_id")) {
    await getPool().execute(`ALTER TABLE workspaces ADD COLUMN owner_id INT NULL`);
    invalidateColumnCache("workspaces");
  }
  const createdBy = await pickCol("workspaces", ["created_by"]);
  if (createdBy) {
    await getPool().execute(
      `UPDATE workspaces SET owner_id = \`${createdBy}\` WHERE owner_id IS NULL`
    );
  }
}

async function memberRoleColumn() {
  return (
    (await pickCol("workspace_members", ["member_role", "role"])) ??
    "member_role"
  );
}

async function currentOwnerColumn() {
  await ensureWorkspaceOwnerColumn();
  return pickCol("workspaces", ["owner_id", "created_by", "user_id"]);
}

async function setWorkspaceMemberRole(
  db: Queryable,
  workspaceId: number,
  userId: number,
  role: "owner" | "member"
): Promise<void> {
  const cols = await getColumns("workspace_members");
  const sets: string[] = [];
  const params: SqlParams = [];
  if (cols.has("member_role")) {
    sets.push("`member_role` = ?");
    params.push(role);
  }
  if (cols.has("role")) {
    sets.push("`role` = ?");
    params.push(role);
  }
  if (sets.length === 0) {
    throw new HttpError(500, "workspace_members has no role column");
  }
  params.push(workspaceId, userId);
  await db.execute(
    `UPDATE workspace_members SET ${sets.join(", ")} WHERE workspace_id = ? AND user_id = ?`,
    params
  );
}

export async function isWorkspaceMember(
  workspaceId: number,
  userId: number,
  db: Queryable = getPool()
): Promise<boolean> {
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
    [workspaceId, userId]
  );
  if (rows[0]) return true;
  await ensureWorkspaceOwnerColumn();
  const [owned] = await db.execute<RowDataPacket[]>(
    `SELECT owner_id FROM workspaces WHERE workspace_id = ? LIMIT 1`,
    [workspaceId]
  );
  return asNumber(owned[0]?.owner_id) === userId;
}

export async function getWorkspaceRole(
  workspaceId: number,
  userId: number,
  db: Queryable = getPool()
): Promise<string | null> {
  await ensureWorkspaceOwnerColumn();
  const [owned] = await db.execute<RowDataPacket[]>(
    `SELECT owner_id FROM workspaces WHERE workspace_id = ? LIMIT 1`,
    [workspaceId]
  );
  if (!owned[0]) return null;
  if (owned[0].owner_id != null && asNumber(owned[0].owner_id) === userId) {
    return "owner";
  }
  const roleCol = await memberRoleColumn();
  const [rows] = await db.execute<RowDataPacket[]>(
    `SELECT \`${roleCol}\` AS member_role FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
    [workspaceId, userId]
  );
  if (rows[0]) return normalizeRole(rows[0].member_role);
  return null;
}

export async function assertWorkspaceAccess(
  workspaceId: number,
  userId: number
): Promise<void> {
  if (!(await isWorkspaceMember(workspaceId, userId))) {
    throw new HttpError(403, "You do not have access to this workspace");
  }
}

export async function assertCanManageWorkspace(
  workspaceId: number,
  userId: number
): Promise<void> {
  const role = await getWorkspaceRole(workspaceId, userId);
  if (!role) {
    throw new HttpError(403, "You do not have access to this workspace");
  }
  if (role !== "owner" && role !== "admin") {
    throw new HttpError(403, "You do not have permission to manage members");
  }
}

export async function getWorkspaceById(
  workspaceId: number
): Promise<WorkspaceRecord> {
  await ensureWorkspaceImageColumn();
  const nameCol = await nameColumn();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT workspace_id, \`${nameCol}\` AS name, description, image_url
     FROM workspaces WHERE workspace_id = ? LIMIT 1`,
    [workspaceId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Workspace not found");
  return {
    workspace_id: asNumber(row.workspace_id),
    name: asString(row.name),
    description: asString(row.description),
    owner: "",
    member_count: 0,
    project_count: 0,
    member_role: null,
    image_url: asNullableString(row.image_url),
  };
}

export async function listWorkspacesForUser(
  userId: number
): Promise<WorkspaceRecord[]> {
  await ensureWorkspaceOwnerColumn();
  await ensureWorkspaceImageColumn();
  const nameCol = await nameColumn();
  const roleCol = await memberRoleColumn();
  const roleSql = `CASE
         WHEN w.owner_id = ? THEN 'owner'
         WHEN LOWER(COALESCE((
           SELECT wm.\`${roleCol}\` FROM workspace_members wm
           WHERE wm.workspace_id = w.workspace_id AND wm.user_id = ?
           LIMIT 1
         ), '')) = 'owner' THEN 'owner'
         ELSE 'member'
       END`;
  const params = [userId, userId, userId, userId];
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT w.workspace_id,
            w.\`${nameCol}\` AS name,
            w.description,
            w.image_url,
            COALESCE((
              SELECT COUNT(*) FROM workspace_members wm2
              WHERE wm2.workspace_id = w.workspace_id
            ), 0) AS member_count,
            COALESCE((
              SELECT COUNT(*) FROM projects p
              WHERE p.workspace_id = w.workspace_id
            ), 0) AS project_count,
            ${roleSql} AS member_role
     FROM workspaces w
     WHERE w.workspace_id IN (
       SELECT workspace_id FROM workspace_members WHERE user_id = ?
     ) OR w.owner_id = ?
     ORDER BY w.workspace_id DESC`,
    params
  );
  return rows.map((row) => {
    const memberRole = normalizeRole(row.member_role);
    return {
      workspace_id: asNumber(row.workspace_id),
      name: asString(row.name),
      description: asString(row.description),
      owner: memberRole,
      member_count: asNumber(row.member_count),
      project_count: asNumber(row.project_count),
      member_role: memberRole,
      image_url: asNullableString(row.image_url),
    };
  });
}

export async function createWorkspace(
  userId: number,
  input: { name: string; description: string }
): Promise<WorkspaceRecord> {
  await ensureWorkspaceOwnerColumn();
  await ensureWorkspaceImageColumn();
  const nameCol = await nameColumn();
  const payload: Record<string, unknown> = {
    [nameCol]: input.name,
    description: input.description,
    owner_id: userId,
    created_by: userId,
  };
  const workspaceId = await insertRow("workspaces", payload);
  try {
    await insertRow("workspace_members", {
      workspace_id: workspaceId,
      user_id: userId,
      member_role: "owner",
      role: "owner",
    });
  } catch {
    // membership insert may fail if role column names differ
  }
  return {
    workspace_id: workspaceId,
    name: input.name,
    description: input.description,
    owner: "owner",
    member_count: 1,
    project_count: 0,
    member_role: "owner",
    image_url: null,
  };
}

export async function updateWorkspace(
  workspaceId: number,
  userId: number,
  patch: { name?: string; description?: string }
): Promise<WorkspaceRecord> {
  await assertCanManageWorkspace(workspaceId, userId);
  const nameCol = await nameColumn();
  const sets: string[] = [];
  const params: SqlParams = [];
  if (patch.name) {
    sets.push(`\`${nameCol}\` = ?`);
    params.push(patch.name);
  }
  if (patch.description !== undefined) {
    sets.push("description = ?");
    params.push(patch.description);
  }
  if (sets.length) {
    params.push(workspaceId);
    await getPool().execute(
      `UPDATE workspaces SET ${sets.join(", ")} WHERE workspace_id = ?`,
      params
    );
  }
  return getWorkspaceById(workspaceId);
}

export async function deleteWorkspace(
  workspaceId: number,
  userId: number
): Promise<void> {
  await assertCanManageWorkspace(workspaceId, userId);
  const role = await getWorkspaceRole(workspaceId, userId);
  if (role !== "owner") {
    throw new HttpError(403, "Only the owner can delete this workspace");
  }
  await getPool().execute(`DELETE FROM workspaces WHERE workspace_id = ?`, [
    workspaceId,
  ]);
}

export async function listWorkspaceMembers(
  workspaceId: number,
  userId: number
): Promise<WorkspaceMemberRecord[]> {
  await assertWorkspaceAccess(workspaceId, userId);
  await getWorkspaceById(workspaceId);
  const roleCol = await memberRoleColumn();
  const statusCol = await pickCol("users", ["status"]);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT u.user_id, u.full_name, u.email, u.profile_image,
            ${statusCol ? "u.status" : `'active' AS status`},
            wm.\`${roleCol}\` AS raw_role, w.owner_id AS owner_user_id
     FROM workspace_members wm
     JOIN users u ON u.user_id = wm.user_id
     JOIN workspaces w ON w.workspace_id = wm.workspace_id
     WHERE wm.workspace_id = ?
     ORDER BY u.full_name`,
    [workspaceId]
  );
  return rows
    .map((row) => {
      const fromRow = normalizeRole(row.raw_role);
      const ownerId =
        row.owner_user_id == null ? 0 : asNumber(row.owner_user_id);
      const isOwner =
        ownerId > 0
          ? asNumber(row.user_id) === ownerId
          : fromRow === "owner";
      return {
        user_id: asNumber(row.user_id),
        full_name: asString(row.full_name),
        email: asString(row.email),
        profile_image: row.profile_image ? asString(row.profile_image) : null,
        member_role: isOwner ? "owner" : fromRow === "admin" ? "admin" : "member",
        status: asString(row.status, "active"),
      };
    })
    .sort((a, b) => Number(b.member_role === "owner") - Number(a.member_role === "owner"));
}

export async function addWorkspaceMember(
  workspaceId: number,
  currentUserId: number,
  memberUserId: number
): Promise<WorkspaceMemberRecord> {
  await getWorkspaceById(workspaceId);
  await assertCanManageWorkspace(workspaceId, currentUserId);
  await assertUserExists(memberUserId);
  if (memberUserId === currentUserId) {
    throw new HttpError(409, "You are already a member");
  }
  const [existing] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
    [workspaceId, memberUserId]
  );
  if (existing[0]) {
    throw new HttpError(409, "User is already a member of this workspace");
  }
  try {
    await insertRow("workspace_members", {
      workspace_id: workspaceId,
      user_id: memberUserId,
      member_role: "member",
      role: "member",
    });
  } catch (error) {
    const { isDuplicateError } = await import("@/lib/api-response");
    if (isDuplicateError(error)) {
      throw new HttpError(409, "User is already a member of this workspace");
    }
    throw error;
  }
  const members = await listWorkspaceMembers(workspaceId, currentUserId);
  const added = members.find((item) => item.user_id === memberUserId);
  if (!added) {
    throw new HttpError(500, "Unable to add member");
  }
  return added;
}

export async function removeWorkspaceMember(
  workspaceId: number,
  currentUserId: number,
  memberUserId: number
): Promise<void> {
  await assertCanManageWorkspace(workspaceId, currentUserId);
  const role = await getWorkspaceRole(workspaceId, memberUserId);
  if (role === "owner") {
    throw new HttpError(
      409,
      "Transfer workspace ownership before removing the owner."
    );
  }
  const workspace = await getWorkspaceById(workspaceId);
  await getPool().execute(
    `DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?`,
    [workspaceId, memberUserId]
  );
  await createNotification({
    userId: memberUserId,
    actorUserId: null,
    type: NOTIFICATION_TYPES.workspaceMemberRemoved,
    title: `You were removed from ${workspace.name}`,
    message: "You no longer have access to this workspace.",
    workspaceId,
    link: "/workspace",
  });
}

export async function resolveWorkspaceOwnerId(
  workspaceId: number,
  db: Queryable = getPool()
): Promise<number> {
  await ensureWorkspaceOwnerColumn();
  const [wsRows] = await db.execute<RowDataPacket[]>(
    `SELECT owner_id FROM workspaces WHERE workspace_id = ? LIMIT 1`,
    [workspaceId]
  );
  const workspace = wsRows[0];
  if (!workspace) {
    throw new HttpError(404, "Workspace not found");
  }
  let ownerId = workspace.owner_id == null ? 0 : asNumber(workspace.owner_id);
  if (!ownerId) {
    const roleCol = await memberRoleColumn();
    const [ownerRows] = await db.execute<RowDataPacket[]>(
      `SELECT user_id FROM workspace_members
       WHERE workspace_id = ? AND LOWER(\`${roleCol}\`) = 'owner'
       LIMIT 1`,
      [workspaceId]
    );
    ownerId = asNumber(ownerRows[0]?.user_id);
  }
  return ownerId;
}

export async function applyAcceptedOwnershipTransfer(
  db: Queryable,
  workspaceId: number,
  expectedCurrentOwnerId: number,
  newOwnerUserId: number
): Promise<void> {
  await ensureWorkspaceOwnerColumn();
  const [wsRows] = await db.execute<RowDataPacket[]>(
    `SELECT owner_id FROM workspaces WHERE workspace_id = ? LIMIT 1 FOR UPDATE`,
    [workspaceId]
  );
  const workspace = wsRows[0];
  if (!workspace) {
    throw new HttpError(404, "Workspace not found");
  }

  const oldOwnerId = await resolveWorkspaceOwnerId(workspaceId, db);
  if (!oldOwnerId || oldOwnerId !== expectedCurrentOwnerId) {
    throw new HttpError(409, "Workspace owner has changed");
  }
  if (newOwnerUserId === oldOwnerId) {
    throw new HttpError(400, "You are already the owner");
  }

  const [memberRows] = await db.execute<RowDataPacket[]>(
    `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND user_id = ? LIMIT 1`,
    [workspaceId, newOwnerUserId]
  );
  if (!memberRows[0]) {
    throw new HttpError(400, "New owner must be a workspace member");
  }

  await setWorkspaceMemberRole(db, workspaceId, newOwnerUserId, "owner");
  await db.execute(`UPDATE workspaces SET owner_id = ? WHERE workspace_id = ?`, [
    newOwnerUserId,
    workspaceId,
  ]);
  await setWorkspaceMemberRole(db, workspaceId, oldOwnerId, "member");
}

export async function transferWorkspaceOwner(
  workspaceId: number,
  currentUserId: number,
  newOwnerUserId: number
): Promise<WorkspaceRecord> {
  const { requestWorkspaceOwnershipTransfer } = await import(
    "@/services/workspace-ownership-transfer.service"
  );
  return requestWorkspaceOwnershipTransfer(
    workspaceId,
    currentUserId,
    newOwnerUserId
  );
}

export async function updateWorkspaceImage(
  workspaceId: number,
  userId: number,
  imageUrl: string | null
): Promise<{ previous: string | null; workspace: WorkspaceRecord }> {
  await ensureWorkspaceImageColumn();
  await assertCanManageWorkspace(workspaceId, userId);
  const current = await getWorkspaceById(workspaceId);
  await getPool().execute(
    `UPDATE workspaces SET image_url = ? WHERE workspace_id = ?`,
    [imageUrl, workspaceId]
  );
  return {
    previous: current.image_url,
    workspace: { ...current, image_url: imageUrl },
  };
}
