import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { isDuplicateError } from "@/lib/api-response";
import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { hashPassword, verifyPassword } from "@/lib/password";
import { getSystemSettings } from "@/services/system-settings.service";
import { normalizeEmail } from "@/lib/email";
import {
  asNullableString,
  asNumber,
  asString,
  insertRow,
  pickCol,
  type SqlParams,
} from "@/lib/schema";
import type { SessionUser } from "@/lib/auth-server";
import { getUserPresence } from "@/lib/app-presence";
import { resolveIanaTimeZone } from "@/app/lib/timezone";

export type PublicUser = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  job_title: string | null;
  timezone: string;
  role?: string;
};

export async function createUser(input: {
  full_name: string;
  email: string;
  password: string;
}): Promise<void> {
  const password_hash = await hashPassword(input.password);
  try {
    await insertRow("users", {
      full_name: input.full_name,
      email: normalizeEmail(input.email),
      password_hash,
      role: "user",
      status: "active",
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      throw new HttpError(409, "This email is already registered");
    }
    throw error;
  }
}

export type UserEmailSearchResult = {
  users: PublicUser[];
  exists: boolean;
  in_workspace: boolean | null;
  self: boolean;
};

function mapPublicSearchRow(row: RowDataPacket): PublicUser {
  return {
    user_id: asNumber(row.user_id),
    full_name: asString(row.full_name),
    email: asString(row.email),
    profile_image: asNullableString(row.profile_image),
    job_title: asNullableString(row.job_title),
    timezone: resolveIanaTimeZone(asString(row.timezone, "Asia/Bangkok")),
  };
}

async function findUsersByEmailQuery(email: string): Promise<PublicUser[]> {
  const normalized = email.trim().toLowerCase();
  const [exact] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, profile_image
     FROM users
     WHERE LOWER(TRIM(email)) = ?
     LIMIT 5`,
    [normalized]
  );
  if (exact[0]) {
    return exact.map(mapPublicSearchRow);
  }

  const like = `%${normalized.replace(/[%_\\]/g, "")}%`;
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, profile_image
     FROM users
     WHERE LOWER(TRIM(email)) LIKE ?
     LIMIT 10`,
    [like]
  );
  return rows.map(mapPublicSearchRow);
}

export async function searchUsersByEmail(
  email: string,
  currentUserId: number
): Promise<UserEmailSearchResult> {
  const matches = await findUsersByEmailQuery(email);
  const users = matches.filter((row) => row.user_id !== currentUserId);
  return {
    users,
    exists: matches.length > 0,
    in_workspace: null,
    self: matches.some((row) => row.user_id === currentUserId) && users.length === 0,
  };
}

export async function searchUsersByEmailForWorkspace(
  email: string,
  workspaceId: number,
  currentUserId: number
): Promise<UserEmailSearchResult> {
  const matches = await findUsersByEmailQuery(email);
  const exists = matches.length > 0;
  if (!exists) {
    return { users: [], exists: false, in_workspace: false, self: false };
  }

  const ids = matches.map((row) => row.user_id);
  const placeholders = ids.map(() => "?").join(", ");
  const [memberRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM workspace_members
     WHERE workspace_id = ? AND user_id IN (${placeholders})`,
    [workspaceId, ...ids]
  );
  const memberIds = new Set(memberRows.map((row) => asNumber(row.user_id)));
  try {
    const [ownerRows] = await getPool().execute<RowDataPacket[]>(
      `SELECT owner_id FROM workspaces WHERE workspace_id = ? LIMIT 1`,
      [workspaceId]
    );
    const ownerId = asNumber(ownerRows[0]?.owner_id);
    if (ownerId > 0) memberIds.add(ownerId);
  } catch {
    // owner_id may be missing on older schemas
  }

  const inWorkspace = matches.filter((row) => memberIds.has(row.user_id));
  const users = inWorkspace.filter((row) => row.user_id !== currentUserId);
  const selfInWorkspace = inWorkspace.some((row) => row.user_id === currentUserId);
  return {
    users,
    exists: true,
    in_workspace: inWorkspace.length > 0,
    self: selfInWorkspace && users.length === 0,
  };
}

export async function getPublicUserById(userId: number): Promise<PublicUser> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, profile_image, job_title, timezone
     FROM users
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );
  if (!rows[0]) throw new HttpError(404, "User not found");
  return mapPublicSearchRow(rows[0]);
}

export type PublicUserProfile = PublicUser & {
  workspaces: { workspace_id: number; name: string }[];
  online: boolean;
  last_seen_at: string | null;
};

export async function getPublicUserForViewer(
  viewerId: number,
  targetId: number
): Promise<PublicUserProfile> {
  if (viewerId !== targetId) {
    const [shared] = await getPool().execute<RowDataPacket[]>(
      `SELECT 1
       FROM workspace_members viewer
       INNER JOIN workspace_members target
         ON target.workspace_id = viewer.workspace_id
       WHERE viewer.user_id = ? AND target.user_id = ?
       LIMIT 1`,
      [viewerId, targetId]
    );
    if (!shared[0]) throw new HttpError(404, "User not found");
  }
  const person = await getPublicUserById(targetId);
  const workspaceName =
    (await pickCol("workspaces", ["workspace_name", "name", "title"])) ??
    "workspace_name";
  const [workspaceRows] = await getPool().execute<RowDataPacket[]>(
    `SELECT DISTINCT w.workspace_id, w.\`${workspaceName}\` AS workspace_name
     FROM workspace_members viewer
     INNER JOIN workspace_members target
       ON target.workspace_id = viewer.workspace_id
     INNER JOIN workspaces w ON w.workspace_id = viewer.workspace_id
     WHERE viewer.user_id = ? AND target.user_id = ?
     ORDER BY w.workspace_id ASC`,
    [viewerId, targetId]
  );
  const presence = await getUserPresence(targetId);
  return {
    ...person,
    workspaces: workspaceRows.map((row) => ({
      workspace_id: asNumber(row.workspace_id),
      name: asString(row.workspace_name),
    })),
    online: presence.online,
    last_seen_at: presence.lastSeenAt,
  };
}

export async function assertUserExists(userId: number): Promise<void> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id FROM users WHERE user_id = ? AND status = 'active' LIMIT 1`,
    [userId]
  );
  if (!rows[0]) throw new HttpError(404, "User not found");
}

export async function updateCurrentUserProfile(
  user: SessionUser,
  input: {
    full_name?: string;
    job_title?: string | null;
    timezone?: string | null;
    profile_image?: string | null;
  }
): Promise<PublicUser> {
  const sets: string[] = [];
  const params: SqlParams = [];
  if (input.full_name !== undefined) {
    sets.push(`full_name = ?`);
    params.push(input.full_name);
  }
  if (input.job_title !== undefined) {
    sets.push(`job_title = ?`);
    params.push(input.job_title);
  }
  if (input.timezone !== undefined) {
    sets.push(`timezone = ?`);
    params.push(resolveIanaTimeZone(input.timezone));
  }
  if (input.profile_image !== undefined) {
    sets.push(`profile_image = ?`);
    params.push(input.profile_image);
  }
  if (sets.length) {
    params.push(user.user_id);
    await getPool().execute<ResultSetHeader>(
      `UPDATE users SET ${sets.join(", ")} WHERE user_id = ?`,
      params
    );
  }
  return getPublicUserById(user.user_id);
}

export async function changeCurrentUserPassword(
  user: SessionUser,
  input: { current_password: string; new_password: string }
): Promise<void> {
  const currentPassword = input.current_password;
  const newPassword = input.new_password;
  if (!currentPassword || !newPassword) {
    throw new HttpError(400, "Current and new password are required.");
  }

  const settings = await getSystemSettings();
  if (newPassword.length < settings.passwordMinLength) {
    throw new HttpError(
      400,
      `Password must be at least ${settings.passwordMinLength} characters.`
    );
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, "New password must be different from the current password.");
  }

  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT password_hash FROM users WHERE user_id = ? LIMIT 1`,
    [user.user_id]
  );
  const stored = String(rows[0]?.password_hash ?? "");
  if (!rows[0] || !(await verifyPassword(currentPassword, stored))) {
    throw new HttpError(400, "Current password is incorrect.");
  }

  const password_hash = await hashPassword(newPassword);
  await getPool().execute<ResultSetHeader>(
    `UPDATE users SET password_hash = ? WHERE user_id = ?`,
    [password_hash, user.user_id]
  );
}
