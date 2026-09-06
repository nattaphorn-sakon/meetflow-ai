"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import NotificationCard from "@/app/components/notifications/NotificationCard";
import NotificationDetailModal from "@/app/components/notifications/NotificationDetailModal";
import type { NotificationItem } from "@/app/types";
import { api, type NotificationDetailDto } from "@/app/lib/api";
import {
  isMeetingInvitationNotification,
  isPendingWorkspaceInvitation,
  isProjectUpdatedNotification,
  isWorkspaceMemberRemovedNotification,
  meetingIdFromNotification,
  notificationClickIntent,
  projectIdFromNotification,
} from "@/app/lib/notification-actions";
import { NOTIFICATION_TYPES } from "@/lib/notification-types";

type BusyKind = "accept" | "decline";

export default function NotificationsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    refresh,
    ensureActiveWorkspace,
    acceptWorkspaceInvitation,
    declineWorkspaceInvitation,
    acceptOwnershipTransfer,
    declineOwnershipTransfer,
    workspaces,
  } = useApp();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [busy, setBusy] = useState<{ id: number; kind: BusyKind } | null>(
    null
  );
  const [clearOpen, setClearOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<NotificationItem | null>(
    null
  );
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [detail, setDetail] = useState<NotificationDetailDto | null>(null);
  const clickLock = useRef(false);

  const timezone = user?.timezone || "Asia/Bangkok";

  const filteredNotifications = notifications.filter((item) => {
    if (filter === "unread") return item.isUnread;
    return true;
  });

  const fallbackDetail = (item: NotificationItem): NotificationDetailDto => ({
    notification_id: Number(item.id),
    title: item.title,
    description: item.desc,
    is_read: true,
    type: item.eventType || item.type,
    link: item.link ?? null,
    created_at: item.time,
    actor_user_id: item.actorUserId,
    actor_name: item.actorName,
    actor_image: item.actorImage,
    workspace_id: item.workspaceId,
    workspace_name: item.workspaceName,
    project_id: item.projectId,
    meeting_id: item.meetingId,
    task_id: item.taskId,
    invitation_id: item.invitationId,
    invitation_status: item.invitationStatus,
    invitation_created_at: item.invitationCreatedAt,
    invitation_responded_at: item.invitationRespondedAt,
    invitation: item.invitationId
      ? {
          invitation_id: item.invitationId,
          status: item.invitationStatus || "pending",
          responded_at: item.invitationRespondedAt ?? null,
          created_at: item.invitationCreatedAt ?? null,
        }
      : null,
    ownership_transfer_id: item.ownershipTransferId,
    ownership_transfer_status: item.ownershipTransferStatus,
    ownership_transfer_created_at: item.ownershipTransferCreatedAt,
    ownership_transfer_responded_at: item.ownershipTransferRespondedAt,
    ownership_transfer: item.ownershipTransferId
      ? {
          ownership_transfer_id: item.ownershipTransferId,
          status: item.ownershipTransferStatus || "pending",
          responded_at: item.ownershipTransferRespondedAt ?? null,
          created_at: item.ownershipTransferCreatedAt ?? null,
        }
      : null,
    actor: item.actorUserId
      ? {
          user_id: item.actorUserId,
          full_name: item.actorName || "Someone",
          profile_image: item.actorImage ?? null,
        }
      : null,
    workspace: item.workspaceId
      ? {
          workspace_id: item.workspaceId,
          name: item.workspaceName || "Workspace",
          accessible: workspaces.some((ws) => ws.dbId === item.workspaceId),
        }
      : null,
    project: item.projectId
      ? {
          project_id: item.projectId,
          name: item.projectName || "Project",
          accessible: true,
        }
      : null,
    meeting: item.meetingId
      ? {
          meeting_id: item.meetingId,
          name: item.meetingTitle || "Meeting",
          accessible: true,
        }
      : null,
    task: item.taskId
      ? {
          task_id: item.taskId,
          name: item.taskTitle || "Task",
          accessible: false,
        }
      : null,
    unavailable: null,
  });

  const loadDetail = async (item: NotificationItem) => {
    const result = await api.notification(Number(item.id));
    if (result.ok && result.data) return result.data;
    return fallbackDetail(item);
  };

  const goIntent = async (
    record: NotificationDetailDto,
    href: string,
    workspaceId: number | null
  ) => {
    if (workspaceId) {
      const switched = await ensureActiveWorkspace(workspaceId);
      if (!switched) {
        setDetail({
          ...record,
          unavailable: "This item is no longer available.",
        });
        return;
      }
    }
    setDetail(null);
    router.push(href);
  };

  const applyIntent = async (record: NotificationDetailDto) => {
    const intent = notificationClickIntent(record);
    if (intent.kind === "workspace-home") {
      setDetail(null);
      await refresh();
      router.push("/workspace");
      return;
    }
    if (intent.kind === "ownership-action") {
      setDetail(null);
      if (intent.workspaceId) {
        await ensureActiveWorkspace(intent.workspaceId);
      }
      router.push("/workspace");
      return;
    }
    if (intent.kind === "invite-modal" || intent.kind === "history-modal") {
      setDetail(record);
      return;
    }
    if (intent.kind === "workspace") {
      await goIntent(record, "/workspace", intent.workspaceId);
      return;
    }
    if (intent.kind === "project") {
      if (intent.workspaceId) {
        const switched = await ensureActiveWorkspace(intent.workspaceId);
        if (!switched) {
          showToast("This project is no longer available.", "error");
          setDetail(null);
          return;
        }
      }
      setDetail(null);
      router.push(`/projects/${intent.projectId}`);
      return;
    }
    if (intent.kind === "meeting") {
      await goIntent(record, `/meetings/${intent.meetingId}`, intent.workspaceId);
      return;
    }
    await goIntent(record, `/tasks/${intent.taskId}`, intent.workspaceId);
  };

  const joinMeetingRoom = async (item: NotificationItem) => {
    const meetingId = item.meetingId ?? meetingIdFromNotification(item);
    if (!meetingId) return;
    if (item.isUnread) void markNotificationRead(item.id);
    if (item.workspaceId) {
      const switched = await ensureActiveWorkspace(item.workspaceId);
      if (!switched) {
        showToast("This meeting is no longer available.", "error");
        return;
      }
    }
    router.push(`/meetings/${meetingId}/room`);
  };

  const activate = async (item: NotificationItem) => {
    if (clickLock.current) return;
    clickLock.current = true;
    void markNotificationRead(item.id);
    try {
      if (isWorkspaceMemberRemovedNotification(item)) {
        setDetail(null);
        await markNotificationRead(item.id);
        await refresh();
        router.push("/workspace");
        return;
      }
      const meetingId = item.meetingId ?? meetingIdFromNotification(item);
      if (isMeetingInvitationNotification(item) && meetingId) {
        await goIntent(
          fallbackDetail(item),
          `/meetings/${meetingId}`,
          item.workspaceId ?? null
        );
        return;
      }
      const projectId = projectIdFromNotification(item);
      if (isProjectUpdatedNotification(item) && projectId) {
        if (item.workspaceId) {
          const switched = await ensureActiveWorkspace(item.workspaceId);
          if (!switched) {
            showToast("This project is no longer available.", "error");
            return;
          }
        }
        setDetail(null);
        router.push(`/projects/${projectId}`);
        return;
      }
      const record = await loadDetail(item);
      await applyIntent(record);
    } finally {
      clickLock.current = false;
    }
  };

  const primaryFor = (item: NotificationDetailDto) => {
    if (isPendingWorkspaceInvitation(item)) return null;
    if (item.unavailable) return null;
    if (
      item.type === NOTIFICATION_TYPES.workspaceInvitation &&
      item.workspace?.accessible
    ) {
      return "View Workspace";
    }
    return null;
  };

  const goPrimary = async (item: NotificationDetailDto) => {
    await applyIntent(item);
  };

  const respond = async (invitationId: number, kind: BusyKind) => {
    if (busy) return;
    setBusy({ id: invitationId, kind });
    const error =
      kind === "accept"
        ? await acceptWorkspaceInvitation(invitationId)
        : await declineWorkspaceInvitation(invitationId);
    setBusy(null);
    if (error) {
      showToast(error, "error");
      return;
    }
    showToast(
      kind === "accept" ? "Invitation accepted" : "Invitation declined",
      kind === "accept" ? "success" : "info"
    );
    if (detail && detail.invitation_id === invitationId) {
      const next = await api.notification(detail.notification_id);
      if (next.ok && next.data) setDetail(next.data);
    }
  };

  const removeOne = async (item: NotificationItem) => {
    if (deletingId) return;
    setDeletingId(item.id);
    const error = await deleteNotification(item.id);
    setDeletingId(null);
    setPendingDelete(null);
    if (error) {
      showToast(error, "error");
      return;
    }
    if (detail && Number(item.id) === detail.notification_id) {
      setDetail(null);
    }
  };

  const respondTransfer = async (transferId: number, kind: BusyKind) => {
    if (busy) return;
    setBusy({ id: transferId, kind });
    const error =
      kind === "accept"
        ? await acceptOwnershipTransfer(transferId)
        : await declineOwnershipTransfer(transferId);
    setBusy(null);
    if (error) {
      showToast(error, "error");
      return;
    }
    showToast(
      kind === "accept"
        ? "Ownership transferred successfully."
        : "Ownership transfer declined",
      kind === "accept" ? "success" : "info"
    );
    if (detail && detail.ownership_transfer_id === transferId) {
      const next = await api.notification(detail.notification_id);
      if (next.ok && next.data) setDetail(next.data);
    }
  };

  return (
    <div className="notifications-container">
      <div className="page-header">
        <h1>Notifications</h1>
        <p>{unreadCount} unread</p>
      </div>

      <div className="filter-buttons">
        <button
          className={`filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
          type="button"
        >
          All
        </button>
        <button
          className={`filter-btn ${filter === "unread" ? "active" : ""}`}
          onClick={() => setFilter("unread")}
          type="button"
        >
          Unread ({unreadCount})
        </button>
        <button
          className="filter-btn"
          type="button"
          onClick={markAllNotificationsRead}
        >
          Mark all as read
        </button>
        <button
          className="filter-btn"
          type="button"
          onClick={() => setClearOpen(true)}
        >
          Clear history
        </button>
      </div>

      <div className="notifications-list">
        {filteredNotifications.length === 0 && (
          <p style={{ color: "#6b7280", fontSize: 13 }}>No notifications yet.</p>
        )}
        {filteredNotifications.map((item) => (
          <NotificationCard
            key={item.id}
            item={item}
            busyKind={
              (item.ownershipTransferId && busy?.id === item.ownershipTransferId) ||
              (item.invitationId && busy?.id === item.invitationId)
                ? busy.kind
                : null
            }
            onActivate={() => void activate(item)}
            onAccept={() => {
              if (item.ownershipTransferId) {
                void respondTransfer(item.ownershipTransferId, "accept");
                return;
              }
              if (!item.invitationId) return;
              void respond(item.invitationId, "accept");
            }}
            onDecline={() => {
              if (item.ownershipTransferId) {
                void respondTransfer(item.ownershipTransferId, "decline");
                return;
              }
              if (!item.invitationId) return;
              void respond(item.invitationId, "decline");
            }}
            onJoin={() => void joinMeetingRoom(item)}
            deleting={deletingId === item.id}
            onDelete={() => setPendingDelete(item)}
          />
        ))}
      </div>

      <NotificationDetailModal
        open={Boolean(detail)}
        detail={detail}
        busyKind={
          detail?.invitation_id && busy?.id === detail.invitation_id
            ? busy.kind
            : detail?.ownership_transfer_id &&
                busy?.id === detail.ownership_transfer_id
              ? busy.kind
              : null
        }
        timezone={timezone}
        onClose={() => setDetail(null)}
        onAccept={() => {
          if (!detail) return;
          if (detail.invitation_id) {
            void respond(detail.invitation_id, "accept");
            return;
          }
          if (detail.ownership_transfer_id) {
            void respondTransfer(detail.ownership_transfer_id, "accept");
          }
        }}
        onDecline={() => {
          if (!detail) return;
          if (detail.invitation_id) {
            void respond(detail.invitation_id, "decline");
            return;
          }
          if (detail.ownership_transfer_id) {
            void respondTransfer(detail.ownership_transfer_id, "decline");
          }
        }}
        onPrimary={detail ? () => void goPrimary(detail) : undefined}
        primaryLabel={detail ? primaryFor(detail) : null}
      />

      <ConfirmDialog
        isOpen={clearOpen}
        onClose={() => setClearOpen(false)}
        onConfirm={() => void clearNotifications()}
        title="Clear notification history?"
        message="This will permanently remove your notifications."
        confirmLabel="Clear"
        cancelLabel="Cancel"
      />

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => {
          if (deletingId) return;
          setPendingDelete(null);
        }}
        onConfirm={() => {
          if (!pendingDelete) return;
          void removeOne(pendingDelete);
        }}
        title="Delete this notification?"
        message="This will permanently remove this notification."
        confirmLabel={deletingId ? "Deleting..." : "Delete"}
        cancelLabel="Cancel"
      />

      <style jsx>{`
        .notifications-container { width: 100%; }
        .page-header h1 { font-size: 20px; font-weight: 700; color: #111827; margin: 0 0 4px 0; }
        .page-header p { font-size: 13px; color: #6b7280; margin: 0 0 20px 0; }
        .filter-buttons { display: flex; gap: 10px; margin-bottom: 24px; flex-wrap: wrap; }
        .filter-btn { padding: 7px 20px; border-radius: 20px; font-size: 13px; font-weight: 500; border: 1px solid #e5e7eb; background: #ffffff; color: #374151; cursor: pointer; }
        .filter-btn.active { background-color: #3b52f6; color: #ffffff; border-color: #3b52f6; font-weight: 600; }
        .notifications-list { display: flex; flex-direction: column; gap: 12px; }

        :global(html.dark) .page-header h1 { color: var(--mf-text); }
        :global(html.dark) .page-header p { color: var(--mf-muted); }
        :global(html.dark) .filter-btn {
          background: var(--mf-card);
          border-color: var(--mf-border);
          color: var(--mf-text);
        }
        :global(html.dark) .filter-btn.active {
          background-color: #3b52f6;
          color: #ffffff;
          border-color: #3b52f6;
        }
      `}</style>
    </div>
  );
}
