import type { RowDataPacket } from "mysql2";

import { isDuplicateError } from "@/lib/api-response";
import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  firstName,
  NOTIFICATION_TYPES,
  REALTIME_EVENTS,
} from "@/lib/notification-types";
import { emitToUser } from "@/lib/realtime-emit";
import {
  asNumber,
  asString,
  ensureWorkspaceInvitationsTable,
  insertRow,
} from "@/lib/schema";
import { createNotification } from "@/services/notification.service";
import { assertUserExists, getPublicUserById } from "@/services/user.service";
import {
  assertCanManageWorkspace,
  getWorkspaceById,
  isWorkspaceMember,
  listWorkspaceMembers,
} from "@/services/workspace.service";

export type WorkspaceInvitationRecord = {
  workspace_invitation_id: number;
  workspace_id: number;
  invited_user_id: number;
  invited_by: number;
  status: string;
  created_at: string | null;
  responded_at: string | null;
};

function mapInvitation(row: RowDataPacket): WorkspaceInvitationRecord {
  return {
    workspace_invitation_id: asNumber(row.workspace_invitation_id),
    workspace_id: asNumber(row.workspace_id),
    invited_user_id: asNumber(row.invited_user_id),
    invited_by: asNumber(row.invited_by),
    status: asString(row.status, "pending"),
    created_at: row.created_at ? asString(row.created_at) : null,
    responded_at: row.responded_at ? asString(row.responded_at) : null,
  };
}

function assertPendingInvitation(row: RowDataPacket, userId: number) {
  if (asNumber(row.invited_user_id) !== userId) {
    throw new HttpError(403, "You no longer have access.");
  }
  const status = asString(row.status);
  if (status === "pending") return;
  if (status === "accepted") {
    throw new HttpError(409, "Invitation has already been accepted.");
  }
  if (status === "expired") {
    throw new HttpError(409, "Invitation has expired.");
  }
  if (status === "declined") {
    throw new HttpError(409, "This invitation was declined.");
  }
  if (status === "cancelled") {
    throw new HttpError(409, "This invitation was cancelled.");
  }
  throw new HttpError(409, "This invitation is no longer pending");
}

export async function inviteWorkspaceMember(
  workspaceId: number,
  invitedBy: number,
  invitedUserId: number
): Promise<WorkspaceInvitationRecord> {
  await ensureWorkspaceInvitationsTable();
  const workspace = await getWorkspaceById(workspaceId);
  await assertCanManageWorkspace(workspaceId, invitedBy);
  await assertUserExists(invitedUserId);
  if (invitedUserId === invitedBy) {
    throw new HttpError(409, "You are already a member");
  }
  if (await isWorkspaceMember(workspaceId, invitedUserId)) {
    throw new HttpError(409, "User is already a member of this workspace");
  }
  const [pending] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_invitations
     WHERE workspace_id = ? AND invited_user_id = ? AND status = 'pending'
     LIMIT 1`,
    [workspaceId, invitedUserId]
  );
  if (pending[0]) {
    throw new HttpError(409, "An invitation is already pending for this user");
  }

  const invitationId = await insertRow("workspace_invitations", {
    workspace_id: workspaceId,
    invited_user_id: invitedUserId,
    invited_by: invitedBy,
    status: "pending",
  });
  const inviter = await getPublicUserById(invitedBy);
  const notification = await createNotification({
    userId: invitedUserId,
    actorUserId: invitedBy,
    type: NOTIFICATION_TYPES.workspaceInvitation,
    title: `${inviter.full_name} invited you to join workspace ${workspace.name}`,
    message:
      "Join this workspace to collaborate on projects, meetings and tasks.",
    workspaceId,
    invitationId,
    link: null,
  });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_invitations WHERE workspace_invitation_id = ? LIMIT 1`,
    [invitationId]
  );
  const invitation = mapInvitation(rows[0]);
  await emitToUser(invitedUserId, REALTIME_EVENTS.workspaceInvitation, {
    invitation,
    notification,
    inviter: {
      user_id: inviter.user_id,
      full_name: inviter.full_name,
      profile_image: inviter.profile_image,
    },
    workspace: { workspace_id: workspace.workspace_id, name: workspace.name },
  });
  return invitation;
}

export async function acceptWorkspaceInvitation(
  invitationId: number,
  userId: number
) {
  await ensureWorkspaceInvitationsTable();
  await withTransaction(async (conn) => {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM workspace_invitations WHERE workspace_invitation_id = ? LIMIT 1 FOR UPDATE`,
      [invitationId]
    );
    const row = rows[0];
    if (!row) throw new HttpError(404, "Invitation not found");
    assertPendingInvitation(row, userId);
    const workspaceId = asNumber(row.workspace_id);
    const [workspaceRows] = await conn.execute<RowDataPacket[]>(
      `SELECT workspace_id FROM workspaces WHERE workspace_id = ? LIMIT 1`,
      [workspaceId]
    );
    if (!workspaceRows[0]) {
      throw new HttpError(404, "You no longer have access.");
    }
    try {
      await insertRow(
        "workspace_members",
        {
          workspace_id: workspaceId,
          user_id: userId,
          member_role: "member",
          role: "member",
        },
        conn
      );
    } catch (error) {
      if (!isDuplicateError(error)) throw error;
    }
    await conn.execute(
      `UPDATE workspace_invitations
       SET status = 'accepted', responded_at = CURRENT_TIMESTAMP
       WHERE workspace_invitation_id = ?`,
      [invitationId]
    );
  });

  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_invitations WHERE workspace_invitation_id = ? LIMIT 1`,
    [invitationId]
  );
  const invitation = mapInvitation(rows[0]);
  const workspace = await getWorkspaceById(invitation.workspace_id);
  const invitee = await getPublicUserById(userId);
  await createNotification({
    userId: invitation.invited_by,
    actorUserId: userId,
    type: NOTIFICATION_TYPES.workspaceInvitationAccepted,
    title: `${firstName(invitee.full_name)} accepted your invitation`,
    message: `${invitee.full_name} joined ${workspace.name}.`,
    workspaceId: invitation.workspace_id,
    invitationId,
    link: "/workspace",
  });
  await emitToUser(
    invitation.invited_by,
    REALTIME_EVENTS.workspaceInvitationResponded,
    { invitation, status: "accepted" }
  );
  await emitToUser(userId, REALTIME_EVENTS.workspaceInvitationResponded, {
    invitation,
    status: "accepted",
  });
  return listWorkspaceMembers(invitation.workspace_id, userId);
}

export async function declineWorkspaceInvitation(
  invitationId: number,
  userId: number
) {
  await ensureWorkspaceInvitationsTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_invitations WHERE workspace_invitation_id = ? LIMIT 1`,
    [invitationId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Invitation not found");
  assertPendingInvitation(row, userId);
  await getPool().execute(
    `UPDATE workspace_invitations
     SET status = 'declined', responded_at = CURRENT_TIMESTAMP
     WHERE workspace_invitation_id = ?`,
    [invitationId]
  );
  const invitation = {
    ...mapInvitation(row),
    status: "declined",
  };
  await emitToUser(invitation.invited_by, REALTIME_EVENTS.workspaceInvitationResponded, {
    invitation,
    status: "declined",
  });
  await emitToUser(userId, REALTIME_EVENTS.workspaceInvitationResponded, {
    invitation,
    status: "declined",
  });
  return invitation;
}

export type PendingInvitationRecord = {
  workspace_invitation_id: number;
  invited_user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  status: string;
  created_at: string | null;
};

export async function listPendingWorkspaceInvitations(
  workspaceId: number,
  userId: number
): Promise<PendingInvitationRecord[]> {
  await ensureWorkspaceInvitationsTable();
  await assertCanManageWorkspace(workspaceId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT wi.workspace_invitation_id, wi.invited_user_id, wi.status, wi.created_at,
            u.full_name, u.email, u.profile_image
     FROM workspace_invitations wi
     JOIN users u ON u.user_id = wi.invited_user_id
     WHERE wi.workspace_id = ? AND wi.status = 'pending'
     ORDER BY wi.workspace_invitation_id DESC`,
    [workspaceId]
  );
  return rows.map((row) => ({
    workspace_invitation_id: asNumber(row.workspace_invitation_id),
    invited_user_id: asNumber(row.invited_user_id),
    full_name: asString(row.full_name),
    email: asString(row.email),
    profile_image: row.profile_image ? asString(row.profile_image) : null,
    status: asString(row.status, "pending"),
    created_at: row.created_at ? asString(row.created_at) : null,
  }));
}

export async function cancelWorkspaceInvitation(
  invitationId: number,
  userId: number
) {
  await ensureWorkspaceInvitationsTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_invitations WHERE workspace_invitation_id = ? LIMIT 1`,
    [invitationId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Invitation not found");
  await assertCanManageWorkspace(asNumber(row.workspace_id), userId);
  if (asString(row.status) !== "pending") {
    throw new HttpError(409, "This invitation is no longer pending");
  }
  await getPool().execute(
    `UPDATE workspace_invitations
     SET status = 'cancelled', responded_at = CURRENT_TIMESTAMP
     WHERE workspace_invitation_id = ? AND status = 'pending'`,
    [invitationId]
  );
  await emitToUser(asNumber(row.invited_user_id), REALTIME_EVENTS.workspaceInvitationResponded, {
    invitation: { ...mapInvitation(row), status: "cancelled" },
    status: "cancelled",
  });
  return { cancelled: true };
}
