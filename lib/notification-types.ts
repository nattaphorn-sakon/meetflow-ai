export const CALL_TIMEOUT_MS = 45_000;

export const NOTIFICATION_TYPES = {
  workspaceInvitation: "workspace_invitation",
  workspaceInvitationAccepted: "workspace_invitation_accepted",
  workspaceInvitationDeclined: "workspace_invitation_declined",
  workspaceMemberRemoved: "workspace_member_removed",
  workspaceOwnershipTransfer: "workspace_ownership_transfer",
  workspaceRoleChanged: "workspace_role_changed",
  projectMemberAdded: "project_member_added",
  projectMemberRemoved: "project_member_removed",
  projectUpdated: "project_updated",
  meetingInvitation: "meeting_invitation",
  meetingCall: "meeting_call",
  meetingMissedCall: "meeting_missed_call",
  taskAssigned: "task_assigned",
  taskUpdated: "task_updated",
  taskCommented: "task_commented",
} as const;

export type NotificationEventType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const REALTIME_EVENTS = {
  notificationNew: "notification:new",
  workspaceInvitation: "workspace-invitation",
  workspaceInvitationResponded: "workspace-invitation-responded",
  workspaceOwnershipResponded: "workspace-ownership-responded",
  meetingCall: "meeting-call",
  meetingCallAccepted: "meeting-call-accepted",
  meetingCallDeclined: "meeting-call-declined",
  meetingCallCancelled: "meeting-call-cancelled",
  meetingCallStatus: "meeting-call-status",
  meetingPresenceJoin: "meeting:presence:join",
  meetingPresenceLeave: "meeting:presence:leave",
  meetingPresenceUpdate: "meeting:presence:update",
  meetingPresenceSnapshot: "meeting:presence:snapshot",
  meetingPresenceGetAll: "meeting:presence:get-all",
  meetingStatusChanged: "meeting_status_changed",
  meetingParticipantsUpdated: "meeting:participants-updated",
  participantJoined: "participant_joined",
  participantLeft: "participant_left",
  transcriptStart: "transcript:start",
  transcriptPartial: "transcript:partial",
  transcriptFinal: "transcript:final",
  transcriptStop: "transcript:stop",
  meetingChatSend: "meeting:chat:send",
  meetingChatMessage: "meeting:chat:message",
  directMessage: "direct-message",
  directMessageRead: "direct-message-read",
  directMessageTyping: "direct-message-typing",
} as const;

export function firstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return "Someone";
  return trimmed.split(/\s+/)[0] ?? trimmed;
}

export function uiTypeForNotification(type: string): "meeting" | "task" | "clock" | "bell" | "workspace" | "recap" {
  if (type === NOTIFICATION_TYPES.workspaceInvitation) return "workspace";
  if (type === NOTIFICATION_TYPES.workspaceInvitationAccepted) return "workspace";
  if (type === NOTIFICATION_TYPES.workspaceInvitationDeclined) return "workspace";
  if (type === NOTIFICATION_TYPES.workspaceMemberRemoved) return "workspace";
  if (type === NOTIFICATION_TYPES.workspaceOwnershipTransfer) return "workspace";
  if (type === NOTIFICATION_TYPES.workspaceRoleChanged) return "workspace";
  if (type === NOTIFICATION_TYPES.projectMemberAdded) return "bell";
  if (type === NOTIFICATION_TYPES.projectMemberRemoved) return "bell";
  if (type === NOTIFICATION_TYPES.projectUpdated) return "bell";
  if (type === NOTIFICATION_TYPES.meetingInvitation) return "meeting";
  if (type === NOTIFICATION_TYPES.meetingCall) return "recap";
  if (type === NOTIFICATION_TYPES.meetingMissedCall) return "recap";
  if (type === NOTIFICATION_TYPES.taskAssigned) return "task";
  if (type === NOTIFICATION_TYPES.taskUpdated) return "clock";
  if (type === NOTIFICATION_TYPES.taskCommented) return "task";
  if (
    type === "meeting" ||
    type === "task" ||
    type === "clock" ||
    type === "bell" ||
    type === "workspace" ||
    type === "recap"
  ) {
    return type;
  }
  return "bell";
}
