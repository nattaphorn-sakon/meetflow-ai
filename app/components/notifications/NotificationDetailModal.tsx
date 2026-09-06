"use client";

import UserAvatar from "@/app/components/ui/UserAvatar";
import ProfileLink from "@/app/components/ui/ProfileLink";
import Modal from "@/app/components/ui/Modal";
import type { NotificationDetailDto } from "@/app/lib/api";
import { formatNotificationStamp } from "@/app/lib/time";
import {
  isPendingWorkspaceInvitation,
  isWorkspaceInvitationNotification,
  workspaceInvitationStatus,
  isPendingOwnershipTransfer,
  isOwnershipTransferNotification,
  ownershipTransferStatus,
} from "@/app/lib/notification-actions";

type BusyKind = "accept" | "decline" | null;

type NotificationDetailModalProps = {
  open: boolean;
  detail: NotificationDetailDto | null;
  busyKind: BusyKind;
  timezone?: string;
  onClose: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
  onPrimary?: () => void;
  primaryLabel?: string | null;
};

function statusLabel(detail: NotificationDetailDto) {
  const workspaceStatus = workspaceInvitationStatus(detail);
  if (workspaceStatus === "accepted") return "Accepted";
  if (workspaceStatus === "declined") return "Declined";
  if (workspaceStatus === "cancelled") return "Cancelled";
  if (workspaceStatus === "expired") return "Expired";
  if (isPendingWorkspaceInvitation(detail)) return "Pending";

  if (isOwnershipTransferNotification(detail)) {
    const status = ownershipTransferStatus(detail);
    if (status === "accepted") return "Accepted";
    if (status === "declined") return "Declined";
    if (status === "pending") return "Pending";
  }

  return null;
}

export default function NotificationDetailModal({
  open,
  detail,
  busyKind,
  timezone,
  onClose,
  onAccept,
  onDecline,
  onPrimary,
  primaryLabel,
}: NotificationDetailModalProps) {
  if (!detail) return null;
  const invite = isWorkspaceInvitationNotification(detail);
  const ownership = isOwnershipTransferNotification(detail);
  const pendingWorkspace =
    isPendingWorkspaceInvitation(detail) && Boolean(detail.invitation_id);
  const pendingOwnership =
    isPendingOwnershipTransfer(detail) &&
    Boolean(detail.ownership_transfer_id);
  const pending = pendingWorkspace || pendingOwnership;
  const busy = Boolean(busyKind);
  const label = statusLabel(detail);
  const invitedAt =
    detail.invitation?.created_at ||
    detail.invitation_created_at ||
    detail.created_at;
  const respondedAt =
    detail.invitation?.responded_at || detail.invitation_responded_at;

  const requestedAt =
    detail.ownership_transfer?.created_at ||
    detail.ownership_transfer_created_at ||
    detail.created_at;
  const respondedAtOwnership =
    detail.ownership_transfer?.responded_at ||
    detail.ownership_transfer_responded_at;

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={
        ownership ? "Ownership Transfer" : invite ? "Workspace Invitation" : "Notification"
      }
      maxWidth="max-w-md"
      compact
      footer={
        pending ? (
          <div className="flex gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={onDecline}
              className="flex-1 rounded-full border border-gray-200 py-2 text-sm font-semibold text-gray-600 disabled:opacity-60"
            >
              {busyKind === "decline" ? "Declining..." : "Decline"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onAccept}
              className="flex-1 rounded-full bg-[#3b52f6] py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {busyKind === "accept"
                ? "Accepting..."
                : pendingOwnership
                  ? "Accept"
                  : "Accept Invitation"}
            </button>
          </div>
        ) : primaryLabel && onPrimary ? (
          <button
            type="button"
            onClick={onPrimary}
            className="w-full rounded-full bg-[#3b52f6] py-2 text-sm font-semibold text-white"
          >
            {primaryLabel}
          </button>
        ) : null
      }
    >
      <div className="flex items-start gap-3">
        <UserAvatar
          userId={detail.actor?.user_id ?? detail.actor_user_id}
          src={detail.actor?.profile_image ?? detail.actor_image}
          name={detail.actor?.full_name ?? detail.actor_name}
          className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-gray-900">
            <ProfileLink
              userId={detail.actor?.user_id ?? detail.actor_user_id}
              className="hover:underline"
            >
              {detail.actor?.full_name ?? detail.actor_name ?? "Someone"}
            </ProfileLink>
          </p>
          <p className="mt-1 text-sm text-gray-700">{detail.title}</p>
          {detail.description ? (
            <p className="mt-1 text-sm text-gray-500">{detail.description}</p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 space-y-1 text-sm text-gray-600">
        {detail.workspace?.name || detail.workspace_name ? (
          <p>
            Workspace:{" "}
            <span className="font-medium text-gray-900">
              {detail.workspace?.name || detail.workspace_name}
            </span>
          </p>
        ) : null}
        {detail.project?.name || detail.project_name ? (
          <p>
            Project:{" "}
            <span className="font-medium text-gray-900">
              {detail.project?.name || detail.project_name}
            </span>
          </p>
        ) : null}
        {detail.meeting?.name || detail.meeting_title ? (
          <p>
            Meeting:{" "}
            <span className="font-medium text-gray-900">
              {detail.meeting?.name || detail.meeting_title}
            </span>
          </p>
        ) : null}
        {detail.task?.name || detail.task_title ? (
          <p>
            Task:{" "}
            <span className="font-medium text-gray-900">
              {detail.task?.name || detail.task_title}
            </span>
          </p>
        ) : null}
        {(invite || ownership) && label ? (
          <p>
            Status: <span className="font-medium text-gray-900">{label}</span>
          </p>
        ) : null}
        {invite && invitedAt ? (
          <p>Invited: {formatNotificationStamp(invitedAt, timezone)}</p>
        ) : null}
        {ownership && requestedAt ? (
          <p>Requested: {formatNotificationStamp(requestedAt, timezone)}</p>
        ) : null}
        {invite && respondedAt ? (
          <p>Responded: {formatNotificationStamp(respondedAt, timezone)}</p>
        ) : null}
        {ownership && respondedAtOwnership ? (
          <p>
            Responded: {formatNotificationStamp(respondedAtOwnership, timezone)}
          </p>
        ) : null}
      </div>

      {detail.unavailable ? (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-800">
          This item is no longer available.
        </p>
      ) : null}
    </Modal>
  );
}
