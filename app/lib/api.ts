import { apiRequest } from "@/app/lib/api-client";

export async function apiGet<T>(url: string) {
  return apiRequest<T>(url);
}

export async function apiSend<T>(
  url: string,
  method: string,
  body?: unknown
) {
  return apiRequest<T>(url, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function meetingDateQuery(date?: string) {
  return date ? `?date=${encodeURIComponent(date)}` : "";
}

export const api = {
  workspaces: () => apiGet<WorkspaceDto[]>("/api/workspaces"),
  createWorkspace: (name: string, description: string) =>
    apiSend<WorkspaceDto>("/api/workspaces", "POST", { name, description }),
  workspaceMembers: (id: number) =>
    apiGet<MemberDto[]>(`/api/workspaces/${id}/members`),
  addWorkspaceMember: (id: number, user_id: number) =>
    apiSend<MemberDto>(`/api/workspaces/${id}/members`, "POST", { user_id }),
  patchWorkspaceMember: (id: number, userId: number, role: string) =>
    apiSend<WorkspaceDto>(`/api/workspaces/${id}/members/${userId}`, "PATCH", {
      role,
    }),
  removeWorkspaceMember: (id: number, userId: number) =>
    apiSend(`/api/workspaces/${id}/members/${userId}`, "DELETE"),
  deleteWorkspace: (id: number) => apiSend(`/api/workspaces/${id}`, "DELETE"),
  patchWorkspace: (id: number, patch: object) =>
    apiSend<WorkspaceDto>(`/api/workspaces/${id}`, "PATCH", patch),
  transferWorkspaceOwner: (id: number, new_owner_user_id: number) =>
    apiSend<WorkspaceDto>(`/api/workspaces/${id}/owner`, "PATCH", {
      new_owner_user_id,
    }),
  uploadWorkspaceImage: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<WorkspaceDto>(`/api/workspaces/${id}/image`, {
      method: "POST",
      body: form,
    });
  },
  deleteWorkspaceImage: (id: number) =>
    apiSend<WorkspaceDto>(`/api/workspaces/${id}/image`, "DELETE"),
  attachments: (relatedType: "project" | "meeting" | "task", relatedId: number) =>
    apiGet<AttachmentDto[]>(
      `/api/attachments?related_type=${relatedType}&related_id=${relatedId}`
    ),
  uploadAttachment: (
    relatedType: "project" | "meeting" | "task",
    relatedId: number,
    file: File
  ) => {
    const form = new FormData();
    form.append("related_type", relatedType);
    form.append("related_id", String(relatedId));
    form.append("file", file);
    return apiRequest<AttachmentDto>("/api/attachments", {
      method: "POST",
      body: form,
    });
  },
  deleteAttachment: (id: number) =>
    apiSend<{ deleted: boolean }>(`/api/attachments/${id}`, "DELETE"),

  projects: (workspaceId?: number) =>
    apiGet<ProjectDto[]>(
      workspaceId
        ? `/api/projects?workspace_id=${workspaceId}`
        : "/api/projects"
    ),
  createProject: (body: object) =>
    apiSend<ProjectDto>("/api/projects", "POST", body),
  project: (id: number) => apiGet<ProjectDto>(`/api/projects/${id}`),
  patchProject: (id: number, patch: object) =>
    apiSend<ProjectDto>(`/api/projects/${id}`, "PATCH", patch),
  deleteProject: (id: number) => apiSend(`/api/projects/${id}`, "DELETE"),
  addProjectMember: (id: number, user_id: number) =>
    apiSend<MemberDto>(`/api/projects/${id}/members`, "POST", { user_id }),
  removeProjectMember: (id: number, userId: number) =>
    apiSend(`/api/projects/${id}/members/${userId}`, "DELETE"),

  meetings: (workspaceId?: number) =>
    apiGet<MeetingDto[]>(
      workspaceId
        ? `/api/meetings?workspace_id=${workspaceId}`
        : "/api/meetings"
    ),
  meeting: (id: number) => apiGet<MeetingDto>(`/api/meetings/${id}`),
  createMeeting: (body: object) =>
    apiSend<MeetingDto>("/api/meetings", "POST", body),
  deleteMeeting: (id: number) => apiSend(`/api/meetings/${id}`, "DELETE"),
  patchMeeting: (id: number, patch: object) =>
    apiSend<MeetingDto>(`/api/meetings/${id}`, "PATCH", patch),
  addParticipant: (id: number, user_id: number) =>
    apiSend(`/api/meetings/${id}/participants`, "POST", { user_id }),
  removeParticipant: (id: number, userId: number) =>
    apiSend(`/api/meetings/${id}/participants/${userId}`, "DELETE"),
  meetingMessages: (id: number) =>
    apiGet<MeetingChatMessageDto[]>(`/api/meetings/${id}/messages`),
  meetingTranscripts: (id: number, date?: string) =>
    apiGet<MeetingTranscriptDto[]>(
      `/api/meetings/${id}/transcripts${meetingDateQuery(date)}`
    ),
  saveMeetingTranscript: (
    id: number,
    body: { text: string; started_at?: string | null; ended_at?: string | null }
  ) => apiSend<MeetingTranscriptDto>(`/api/meetings/${id}/transcripts`, "POST", body),
  meetingSummary: (id: number, date?: string) =>
    apiGet<MeetingAiSummaryDto>(
      `/api/meetings/${id}/summary${meetingDateQuery(date)}`
    ),
  generateMeetingSummary: (id: number, date?: string) =>
    apiSend<MeetingAiSummaryDto>(
      `/api/meetings/${id}/summary/generate${meetingDateQuery(date)}`,
      "POST"
    ),
  meetingActionItems: (id: number, date?: string) =>
    apiGet<MeetingActionItemDto[]>(
      `/api/meetings/${id}/action-items${meetingDateQuery(date)}`
    ),
  generateMeetingActionItems: (id: number, date?: string) =>
    apiSend<MeetingActionItemDto[]>(
      `/api/meetings/${id}/action-items/generate${meetingDateQuery(date)}`,
      "POST"
    ),
  markActionItemConverted: (meetingId: number, itemId: number, taskId: number) =>
    apiSend<MeetingActionItemDto>(
      `/api/meetings/${meetingId}/action-items/${itemId}/converted`,
      "POST",
      { task_id: taskId }
    ),

  tasks: (workspaceId?: number) =>
    apiGet<TaskDto[]>(
      workspaceId ? `/api/tasks?workspace_id=${workspaceId}` : "/api/tasks"
    ),
  createTask: (body: object) => apiSend<TaskDto>("/api/tasks", "POST", body),
  patchTask: (id: number, patch: object) =>
    apiSend<TaskDto>(`/api/tasks/${id}`, "PATCH", patch),
  deleteTask: (id: number) => apiSend(`/api/tasks/${id}`, "DELETE"),
  taskComments: (id: number) =>
    apiGet<TaskCommentDto[]>(`/api/tasks/${id}/comments`),
  addTaskComment: (id: number, body: string) =>
    apiSend<TaskCommentDto>(`/api/tasks/${id}/comments`, "POST", { body }),
  user: (id: number) => apiGet<ProfileDto>(`/api/users/${id}`),
  directMessageInbox: () => apiGet<DirectMessageInboxDto>("/api/messages"),
  directMessages: (userId: number) =>
    apiGet<DirectMessageDto[]>(`/api/users/${userId}/messages`),
  sendDirectMessage: (userId: number, message: string) =>
    apiSend<DirectMessageDto>(`/api/users/${userId}/messages`, "POST", {
      message,
    }),
  sendDirectMessageTyping: (userId: number, typing: boolean) =>
    apiSend(`/api/users/${userId}/typing`, "POST", { typing }),
  uploadDirectMessage: (userId: number, file: File, message = "") => {
    const form = new FormData();
    form.append("file", file);
    form.append("message", message);
    return apiRequest<DirectMessageDto>(
      `/api/users/${userId}/messages/attachments`,
      { method: "POST", body: form }
    );
  },

  notifications: () => apiGet<NotificationDto[]>("/api/notifications"),
  notification: (id: number) =>
    apiGet<NotificationDetailDto>(`/api/notifications/${id}`),
  readNotification: (id: number) =>
    apiSend(`/api/notifications/${id}/read`, "PATCH"),
  readAllNotifications: () => apiSend("/api/notifications/read-all", "PATCH"),
  deleteNotification: (id: number) =>
    apiSend(`/api/notifications/${id}`, "DELETE"),
  acceptWorkspaceInvitation: (id: number) =>
    apiSend(`/api/workspace-invitations/${id}/accept`, "POST"),
  declineWorkspaceInvitation: (id: number) =>
    apiSend(`/api/workspace-invitations/${id}/decline`, "POST"),
  acceptOwnershipTransfer: (id: number) =>
    apiSend(`/api/workspace-ownership-transfers/${id}/accept`, "POST"),
  declineOwnershipTransfer: (id: number) =>
    apiSend(`/api/workspace-ownership-transfers/${id}/decline`, "POST"),
  cancelWorkspaceInvitation: (id: number) =>
    apiSend(`/api/workspace-invitations/${id}/cancel`, "POST"),
  workspaceInvitations: (workspaceId: number) =>
    apiGet<PendingInvitationDto[]>(`/api/workspaces/${workspaceId}/invitations`),
  pendingOwnershipTransfer: (workspaceId: number) =>
    apiGet<PendingOwnershipTransferDto | null>(
      `/api/workspaces/${workspaceId}/ownership-transfer`
    ),
  realtimeToken: () => apiSend<{ token: string }>("/api/realtime/token", "POST"),
  livePresence: () =>
    apiGet<{ meetings: Record<string, number> }>("/api/meetings/live"),
  joinLivePresence: (meetingId: number | string) =>
    apiSend<{
      meetingId: string;
      activeCount: number;
      meetings: Record<string, number>;
      status?: string;
      participants?: {
        user_id: number;
        full_name: string;
        email: string;
        profile_image: string | null;
      }[];
    }>(`/api/meetings/${meetingId}/live`, "POST"),
  joinMeetingRoom: (meetingId: number | string) =>
    apiSend<{
      meetingId: string;
      activeCount: number;
      meetings: Record<string, number>;
      status: string;
      participants: {
        user_id: number;
        full_name: string;
        email: string;
        profile_image: string | null;
      }[];
      activeParticipants: {
        user_id: number;
        full_name: string;
        email: string;
        profile_image: string | null;
      }[];
    }>(`/api/meetings/${meetingId}/join`, "POST"),
  liveMeetingRoom: (meetingId: number | string) =>
    apiGet<{
      meeting_id: number;
      status: string;
      participants: {
        user_id: number;
        full_name: string;
        email: string;
        profile_image: string | null;
      }[];
    }>(`/api/meetings/${meetingId}/live`),
  activeParticipants: (meetingId: number | string) =>
    apiGet<
      {
        user_id: number;
        full_name: string;
        email: string;
        profile_image: string | null;
      }[]
    >(`/api/meetings/${meetingId}/active-participants`),
  leaveLivePresence: (meetingId: number | string) =>
    apiSend<{
      meetingId: string;
      activeCount: number;
      meetings: Record<string, number>;
    }>(`/api/meetings/${meetingId}/live`, "DELETE"),
  incomingCalls: () =>
    apiGet<IncomingCallDto[]>("/api/me/incoming-calls"),
  startMeetingCall: (meetingId: number) =>
    apiSend<{ calls: MeetingCallRecordDto[]; timeout_ms: number }>(
      `/api/meetings/${meetingId}/call`,
      "POST"
    ),
  cancelMeetingCall: (meetingId: number) =>
    apiSend(`/api/meetings/${meetingId}/call/cancel`, "POST"),
  meetingCallStatus: (meetingId: number) =>
    apiGet<MeetingCallStatusDto[]>(`/api/meetings/${meetingId}/call-status`),
  joinMeetingCall: (callId: number) =>
    apiSend<{ meeting_id: number }>(`/api/meeting-calls/${callId}/join`, "POST"),
  declineMeetingCall: (callId: number) =>
    apiSend(`/api/meeting-calls/${callId}/decline`, "POST"),
  missMeetingCall: (callId: number) =>
    apiSend(`/api/meeting-calls/${callId}/missed`, "POST"),
  leaveMeetingCall: (meetingId: number) =>
    apiSend(`/api/meetings/${meetingId}/leave-call`, "POST"),
  heartbeatPresence: () => apiSend<{ online: boolean }>("/api/presence", "POST"),

  dashboard: (workspaceId?: number) =>
    apiGet<DashboardDto>(
      workspaceId
        ? `/api/dashboard?workspace_id=${workspaceId}`
        : "/api/dashboard"
    ),
  search: (q: string, workspaceId?: number) => {
    const params = new URLSearchParams({ q });
    if (workspaceId) params.set("workspace_id", String(workspaceId));
    return apiGet<{
      projects: { id: number; title: string }[];
      meetings: { id: number; title: string }[];
      tasks: { id: number; title: string }[];
    }>(`/api/search?${params.toString()}`);
  },
  reports: (options?: { workspaceId?: number; projectId?: number }) => {
    const params = new URLSearchParams();
    if (options?.workspaceId) params.set("workspace_id", String(options.workspaceId));
    if (options?.projectId) params.set("project_id", String(options.projectId));
    const query = params.toString();
    return apiGet<ReportsDto>(query ? `/api/reports?${query}` : "/api/reports");
  },
  profile: () => apiGet<ProfileDto>("/api/profile"),
  patchProfile: (body: object) => apiSend<ProfileDto>("/api/profile", "PATCH", body),
  uploadAvatar: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<ProfileDto>("/api/profile/avatar", {
      method: "POST",
      body: form,
    });
  },
  deleteAvatar: () => apiSend<ProfileDto>("/api/profile/avatar", "DELETE"),
  changePassword: (body: { current_password: string; new_password: string }) =>
    apiSend<{ updated: boolean }>("/api/profile/password", "PATCH", body),
};

export type WorkspaceDto = {
  workspace_id: number;
  name: string;
  description: string;
  member_count: number;
  project_count: number;
  member_role: string | null;
  image_url: string | null;
};

export type MemberDto = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  member_role?: string;
  project_role?: string;
  status?: string;
};

export type ProjectDto = {
  project_id: number;
  workspace_id: number;
  title: string;
  description: string;
  status: string;
  progress: number;
  start_date: string | null;
  due_date: string | null;
  members: MemberDto[];
};

export type MeetingDto = {
  meeting_id: number;
  project_id: number;
  workspace_id?: number;
  title: string;
  description: string;
  notes: string;
  meeting_date: string | null;
  start_time: string | null;
  end_time?: string | null;
  duration: string | null;
  ai_enabled: boolean;
  status: string;
  live_started_at: string | null;
  live_ended_at: string | null;
  created_at?: string | null;
  created_by?: number;
  creator?: {
    user_id: number;
    full_name: string;
    profile_image: string | null;
  } | null;
  participants: {
    user_id: number;
    full_name: string;
    email: string;
    profile_image: string | null;
  }[];
};

export type MeetingChatMessageDto = {
  id: number;
  meetingId: number;
  message: string;
  createdAt: string;
  sender: {
    id: number;
    name: string;
    avatar: string | null;
  };
};

export type DirectMessageDto = {
  id: number;
  senderUserId: number;
  recipientUserId: number;
  message: string;
  createdAt: string;
  readAt: string | null;
  attachment: {
    url: string;
    name: string;
    type: string;
    size: number;
  } | null;
  sender: {
    id: number;
    name: string;
    avatar: string | null;
  };
};

export type DirectMessageConversationDto = {
  peer: {
    id: number;
    name: string;
    avatar: string | null;
    online: boolean;
  };
  latestMessage: DirectMessageDto;
  unreadCount: number;
};

export type DirectMessageInboxDto = {
  conversations: DirectMessageConversationDto[];
  unreadCount: number;
};

export type MeetingTranscriptDto = {
  id: number;
  meeting_id: number;
  user_id: number;
  speaker_name: string;
  text: string;
  started_at: string | null;
  ended_at: string | null;
  is_final: boolean;
  created_at: string | null;
  profile_image: string | null;
};

export type MeetingAiSummaryDto = {
  summary: string;
  generated_at: string | null;
  latest_transcript_at: string | null;
  stale: boolean;
  has_transcript: boolean;
};

export type MeetingActionItemDto = {
  id: number;
  meeting_id: number;
  title: string;
  description: string | null;
  assignee_name: string | null;
  assignee_user_id: number | null;
  due_date: string | null;
  converted_task_id: number | null;
  session_date: string | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export type AttachmentDto = {
  attachment_id: number;
  file_name: string;
  file_url: string | null;
  mime_type: string | null;
  file_size: number | null;
  related_type: string;
  related_id: number;
  uploaded_by: number;
};

export type TaskDto = {
  task_id: number;
  project_id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  assigned_to: number | null;
  assignee_name: string | null;
  assignee_image: string | null;
  due_date: string | null;
  created_at?: string | null;
};

export type TaskCommentDto = {
  comment_id: number;
  task_id: number;
  user_id: number;
  body: string;
  created_at: string | null;
  author_name: string;
  author_image: string | null;
};

export type NotificationDto = {
  notification_id: number;
  title: string;
  description: string;
  is_read: boolean;
  type: string;
  ui_type?: string;
  link: string | null;
  created_at: string | null;
  actor_user_id?: number | null;
  actor_name?: string | null;
  actor_image?: string | null;
  workspace_id?: number | null;
  workspace_name?: string | null;
  project_id?: number | null;
  meeting_id?: number | null;
  task_id?: number | null;
  invitation_id?: number | null;
  invitation_status?: string | null;
  invitation_created_at?: string | null;
  invitation_responded_at?: string | null;
  invitation?: {
    invitation_id: number;
    status: string;
    responded_at: string | null;
    created_at?: string | null;
  } | null;
  ownership_transfer_id?: number | null;
  ownership_transfer_status?: string | null;
  ownership_transfer_created_at?: string | null;
  ownership_transfer_responded_at?: string | null;
  ownership_transfer?: {
    ownership_transfer_id: number;
    status: string;
    responded_at: string | null;
    created_at?: string | null;
  } | null;
  project_name?: string | null;
  meeting_title?: string | null;
  task_title?: string | null;
};

export type NotificationDetailDto = NotificationDto & {
  actor: {
    user_id: number;
    full_name: string;
    profile_image: string | null;
  } | null;
  workspace: { workspace_id: number; name: string; accessible: boolean } | null;
  project: { project_id: number; name: string; accessible: boolean } | null;
  meeting: { meeting_id: number; name: string; accessible: boolean } | null;
  task: { task_id: number; name: string; accessible: boolean } | null;
  unavailable: string | null;
};

export type PendingOwnershipTransferDto = {
  ownership_transfer_id: number;
  workspace_id: number;
  from_user_id: number;
  to_user_id: number;
  status: string;
  created_at: string | null;
  to_full_name: string;
  to_email: string;
  to_profile_image: string | null;
  from_full_name: string;
};

export type PendingInvitationDto = {
  workspace_invitation_id: number;
  invited_user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  status: string;
  created_at: string | null;
};

export type IncomingCallDto = {
  meeting_call_id: number;
  meeting_id: number;
  meeting_title: string;
  workspace_id: number;
  workspace_name: string;
  expires_at: string | null;
  timeout_ms: number;
  caller: {
    user_id: number;
    full_name: string;
    profile_image: string | null;
  };
};

export type MeetingCallRecordDto = {
  meeting_call_id: number;
  meeting_id: number;
  caller_user_id: number;
  callee_user_id: number;
  status: string;
  created_at: string | null;
  expires_at: string | null;
};

export type MeetingCallStatusDto = {
  user_id: number;
  full_name: string;
  profile_image: string | null;
  status: string;
};

export type ProfileDto = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  job_title: string | null;
  timezone: string;
  workspaces?: { workspace_id: number; name: string }[];
  online?: boolean;
  last_seen_at?: string | null;
};

export type DashboardDto = {
  totalProjects: number;
  activeProjects: number;
  totalMeetings: number;
  upcomingMeetings: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  weeklyActivity: { day: string; date: string; meetings: number; tasks: number }[];
  todayMeetings: { id: number; title: string; time: string; date: string; status: string }[];
  recentMeetings: {
    id: number;
    title: string;
    date: string;
    time: string;
    duration: string;
    people: number;
    status: string;
    ai: boolean;
  }[];
  activities: {
    id: number;
    title: string;
    desc: string;
    time: string;
    type: string;
    link: string;
  }[];
  upcomingDeadlines: {
    id: number;
    title: string;
    dueDate: string;
    progress: number;
    status: string;
  }[];
};

export type ReportsDto = {
  totalMeetings: number;
  totalHours: number;
  participants: number;
  aiSummaries: number;
  projectCount?: number;
  meetingTrend: { week: string; count: number }[];
  taskStatus: { completed: number; inProgress: number; todo: number };
  downloadHistory: { id?: number; name: string; date: string; size: string }[];
};

