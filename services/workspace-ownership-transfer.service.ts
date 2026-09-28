import type { RowDataPacket } from "mysql2";

import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { NOTIFICATION_TYPES, REALTIME_EVENTS } from "@/lib/notification-types";
import { emitToUser } from "@/lib/realtime-emit";
import {
  asNumber,
  asString,
  ensureWorkspaceOwnershipTransfersTable,
  insertRow,
} from "@/lib/schema";
import { createNotification } from "@/services/notification.service";
import {
  applyAcceptedOwnershipTransfer,
  assertWorkspaceAccess,
  getWorkspaceById,
  isWorkspaceMember,
  listWorkspacesForUser,
  resolveWorkspaceOwnerId,
  type WorkspaceRecord,
} from "@/services/workspace.service";

export type OwnershipTransferRecord = {
  ownership_transfer_id: number;
  workspace_id: number;
  from_user_id: number;
  to_user_id: number;
  status: string;
  created_at: string | null;
  responded_at: string | null;
};

export type PendingOwnershipTransferRecord = OwnershipTransferRecord & {
  to_full_name: string;
  to_email: string;
  to_profile_image: string | null;
  from_full_name: string;
};

export async function getPendingOwnershipTransfer(
  workspaceId: number,
  userId: number
): Promise<PendingOwnershipTransferRecord | null> {
  await ensureWorkspaceOwnershipTransfersTable();
  await assertWorkspaceAccess(workspaceId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT t.ownership_transfer_id, t.workspace_id, t.from_user_id, t.to_user_id,
            t.status, t.created_at, t.responded_at,
            to_u.full_name AS to_full_name, to_u.email AS to_email,
            to_u.profile_image AS to_profile_image,
            from_u.full_name AS from_full_name
     FROM workspace_ownership_transfers t
     JOIN users to_u ON to_u.user_id = t.to_user_id
     JOIN users from_u ON from_u.user_id = t.from_user_id
     WHERE t.workspace_id = ? AND t.status = 'pending'
     LIMIT 1`,
    [workspaceId]
  );
  const row = rows[0];
  if (!row) return null;
  return {
    ...mapTransfer(row),
    to_full_name: asString(row.to_full_name),
    to_email: asString(row.to_email),
    to_profile_image: row.to_profile_image ? asString(row.to_profile_image) : null,
    from_full_name: asString(row.from_full_name),
  };
}

function mapTransfer(row: RowDataPacket): OwnershipTransferRecord {
  return {
    ownership_transfer_id: asNumber(row.ownership_transfer_id),
    workspace_id: asNumber(row.workspace_id),
    from_user_id: asNumber(row.from_user_id),
    to_user_id: asNumber(row.to_user_id),
    status: asString(row.status, "pending"),
    created_at: row.created_at ? asString(row.created_at) : null,
    responded_at: row.responded_at ? asString(row.responded_at) : null,
  };
}

function assertPendingTransfer(row: RowDataPacket, userId: number) {
  if (asNumber(row.to_user_id) !== userId) {
    throw new HttpError(403, "This ownership transfer is not for you.");
  }
  const status = asString(row.status);
  if (status === "pending") return;
  if (status === "accepted") {
    throw new HttpError(409, "This ownership transfer has already been accepted.");
  }
  if (status === "declined") {
    throw new HttpError(409, "This ownership transfer was declined.");
  }
  if (status === "cancelled") {
    throw new HttpError(409, "This ownership transfer was cancelled.");
  }
  throw new HttpError(409, "This ownership transfer is no longer pending");
}

export async function requestWorkspaceOwnershipTransfer(
  workspaceId: number,
  currentUserId: number,
  newOwnerUserId: number
): Promise<WorkspaceRecord> {
  await ensureWorkspaceOwnershipTransfersTable();
  const workspace = await getWorkspaceById(workspaceId);
  if (newOwnerUserId === currentUserId) {
    throw new HttpError(400, "You are already the owner");
  }

  const ownerId = await resolveWorkspaceOwnerId(workspaceId);
  if (!ownerId || ownerId !== currentUserId) {
    throw new HttpError(403, "Only the current owner can transfer ownership");
  }
  if (!(await isWorkspaceMember(workspaceId, newOwnerUserId))) {
    throw new HttpError(400, "New owner must be a workspace member");
  }

  const [pending] = await getPool().execute<RowDataPacket[]>(
    `SELECT ownership_transfer_id FROM workspace_ownership_transfers
     WHERE workspace_id = ? AND status = 'pending'
     LIMIT 1`,
    [workspaceId]
  );
  if (pending[0]) {
    throw new HttpError(409, "An ownership transfer is already pending");
  }

  const transferId = await insertRow("workspace_ownership_transfers", {
    workspace_id: workspaceId,
    from_user_id: currentUserId,
    to_user_id: newOwnerUserId,
    status: "pending",
  });

  await createNotification({
    userId: newOwnerUserId,
    actorUserId: currentUserId,
    type: NOTIFICATION_TYPES.workspaceOwnershipTransfer,
    title: `You have been asked to become the owner of ${workspace.name}`,
    message: workspace.name,
    workspaceId,
    ownershipTransferId: transferId,
    link: "/workspace",
  });

  const list = await listWorkspacesForUser(currentUserId);
  return (
    list.find((item) => item.workspace_id === workspaceId) ?? workspace
  );
}

export async function acceptWorkspaceOwnershipTransfer(
  transferId: number,
  userId: number
) {
  await ensureWorkspaceOwnershipTransfersTable();
  const accepted = await withTransaction(async (conn) => {
    const [rows] = await conn.execute<RowDataPacket[]>(
      `SELECT * FROM workspace_ownership_transfers
       WHERE ownership_transfer_id = ? LIMIT 1 FOR UPDATE`,
      [transferId]
    );
    const row = rows[0];
    if (!row) throw new HttpError(404, "Ownership transfer not found");
    assertPendingTransfer(row, userId);
    const transfer = mapTransfer(row);

    await applyAcceptedOwnershipTransfer(
      conn,
      transfer.workspace_id,
      transfer.from_user_id,
      transfer.to_user_id
    );

    await conn.execute(
      `UPDATE workspace_ownership_transfers
       SET status = 'accepted', responded_at = CURRENT_TIMESTAMP
       WHERE ownership_transfer_id = ? AND status = 'pending'`,
      [transferId]
    );
    return transfer;
  });
  const transfer = accepted;
  const { alignProjectsWithWorkspaceOwner } = await import(
    "@/services/project.service"
  );
  await alignProjectsWithWorkspaceOwner(
    transfer.workspace_id,
    transfer.to_user_id
  );

  const workspace = await getWorkspaceById(transfer.workspace_id);
  await createNotification({
    userId: transfer.from_user_id,
    actorUserId: userId,
    type: NOTIFICATION_TYPES.workspaceRoleChanged,
    title: `Your role in ${workspace.name} has changed`,
    message: "Owner → Member",
    workspaceId: transfer.workspace_id,
    ownershipTransferId: transfer.ownership_transfer_id,
    link: "/workspace",
  });

  const payload = { transfer: { ...transfer, status: "accepted" }, status: "accepted" };
  await emitToUser(transfer.from_user_id, REALTIME_EVENTS.workspaceOwnershipResponded, payload);
  await emitToUser(transfer.to_user_id, REALTIME_EVENTS.workspaceOwnershipResponded, payload);
  return { accepted: true, workspace };
}

export async function declineWorkspaceOwnershipTransfer(
  transferId: number,
  userId: number
) {
  await ensureWorkspaceOwnershipTransfersTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM workspace_ownership_transfers
     WHERE ownership_transfer_id = ? LIMIT 1`,
    [transferId]
  );
  const row = rows[0];
  if (!row) throw new HttpError(404, "Ownership transfer not found");
  assertPendingTransfer(row, userId);

  await getPool().execute(
    `UPDATE workspace_ownership_transfers
     SET status = 'declined', responded_at = CURRENT_TIMESTAMP
     WHERE ownership_transfer_id = ? AND status = 'pending'`,
    [transferId]
  );

  const transfer = { ...mapTransfer(row), status: "declined" };
  const payload = { transfer, status: "declined" };
  await emitToUser(transfer.from_user_id, REALTIME_EVENTS.workspaceOwnershipResponded, payload);
  await emitToUser(transfer.to_user_id, REALTIME_EVENTS.workspaceOwnershipResponded, payload);
  return { declined: true };
}
