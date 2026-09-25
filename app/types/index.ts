export type ProjectStatus =
  | "Planning"
  | "In Progress"
  | "At Risk"
  | "Completed";

export type TaskStatus = "To Do" | "In Progress" | "Done";

export type TaskPriority = "High" | "Medium" | "Low";

export type MeetingStatus =
  | "Upcoming"
  | "Past"
  | "In Progress"
  | "Completed"
  | "Cancelled"
  | "SCHEDULED"
  | "IN_PROGRESS"
  | "ENDED";

export interface Workspace {
  id: string;
  dbId?: number;
  name: string;
  description: string;
  owner: string;
  plan: string;
  memberCount: number;
  projectCount: number;
  color: string;
  imageUrl: string | null;
  active?: boolean;
}

export interface WorkspaceMember {
  id: string;
  userId?: number;
  workspaceId: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Member";
  status: "Active" | "Pending";
  profileImage?: string | null;
}

export interface ProjectMember {
  userId?: number;
  name: string;
  email?: string;
  role: string;
  initials: string;
  color: string;
  profileImage?: string | null;
}

export interface Project {
  id: number;
  dbId?: number;
  title: string;
  description: string;
  status: ProjectStatus;
  progress: number;
  tasks: number;
  dueDate: string;
  startDate: string;
  workspaceId: string;
  workspaceName: string;
  members: ProjectMember[];
  taskSummary: { todo: number; inProgress: number; completed: number };
  recentTasks: { title: string; assignee: string; status: string }[];
  meetings: { title: string; time: string }[];
}

export interface TaskComment {
  id: string;
  author: string;
  authorInitials: string;
  authorColor: string;
  authorUserId?: number;
  authorImage?: string | null;
  text: string;
  time: string;
}

export interface Task {
  id: number;
  title: string;
  description: string;
  project: string;
  projectId: number;
  projectColor: string;
  assignee: string;
  assigneeUserId?: number | null;
  assigneeInitials: string;
  assigneeColor: string;
  assigneeProfileImage?: string | null;
  priority: TaskPriority;
  due: string;
  dueDate?: string;
  createdAt?: string | null;
  status: TaskStatus;
  tag: string;
  tagColor: string;
  comments: TaskComment[];
  createdFromMeeting?: string;
  createdFromMeetingId?: number;
}

export interface MeetingSummary {
  points: string[];
  actionItems: string[];
}

export interface TranscriptEntry {
  id: number;
  name: string;
  time: string;
  text: string;
}

export interface Meeting {
  id: number;
  dbId?: number;
  title: string;
  date: string;
  time: string;
  endTime?: string;
  duration: string;
  people: number;
  project: string;
  projectId?: number;
  workspaceId?: number;
  createdBy?: number;
  createdAt?: string | null;
  creator?: {
    userId: number;
    name: string;
    profileImage: string | null;
  } | null;
  ai: boolean;
  status: MeetingStatus;
  liveStartedAt?: string | null;
  liveEndedAt?: string | null;
  description?: string;
  members: {
    initials: string;
    color: string;
    name?: string;
    email?: string;
    userId?: number;
    profileImage?: string | null;
  }[];
  summary?: MeetingSummary;
  transcript?: TranscriptEntry[];
  keyPoints?: string[];
  decisions?: string[];
  actionItems?: ActionItem[];
  notes?: string;
  chat?: ChatMessage[];
  aiProcessing?: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  isUnread: boolean;
  type: "meeting" | "task" | "clock" | "bell" | "workspace" | "recap";
  eventType?: string;
  link?: string;
  actorName?: string | null;
  actorImage?: string | null;
  actorUserId?: number | null;
  workspaceId?: number | null;
  workspaceName?: string | null;
  projectId?: number | null;
  meetingId?: number | null;
  taskId?: number | null;
  invitationId?: number | null;
  invitationStatus?: string | null;
  invitationCreatedAt?: string | null;
  invitationRespondedAt?: string | null;
  invitation?: {
    invitation_id: number;
    status: string;
    responded_at: string | null;
    created_at?: string | null;
  } | null;
  ownershipTransferId?: number | null;
  ownershipTransferStatus?: string | null;
  ownershipTransferCreatedAt?: string | null;
  ownershipTransferRespondedAt?: string | null;
  ownership_transfer?: {
    ownership_transfer_id: number;
    status: string;
    responded_at: string | null;
    created_at?: string | null;
  } | null;
  projectName?: string | null;
  meetingTitle?: string | null;
  taskTitle?: string | null;
}

export interface DirectoryMember {
  id: string;
  userId?: number;
  name: string;
  email: string;
  initials: string;
  color: string;
  role: string;
  profileImage?: string | null;
}

export interface ActionItem {
  id: string;
  text: string;
  converted: boolean;
  taskId?: number;
}

export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  time: string;
}

export interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string;
  timezone: string;
  profileImage?: string | null;
}

export type UserRole = "admin" | "user";

export type ThemePreference = "light" | "dark" | "system";
export type LanguagePreference = "en" | "th";
export type TimeFormatPreference = "12h" | "24h";

export interface UserSettings {
  theme: ThemePreference;
  language: LanguagePreference;
  timeFormat: TimeFormatPreference;
  notifications: {
    emailMeetings: boolean;
    emailSummary: boolean;
    desktopAlerts: boolean;
  };
  integrations: {
    googleCalendar: boolean;
    zoom: boolean;
    slack: boolean;
    notion: boolean;
  };
  twoFactor: boolean;
}

export interface AuthUser {
  id: string;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  profileImage?: string | null;
  role: UserRole;
  jobTitle: string;
  timezone: string;
  settings: UserSettings;
}

export interface MeetingSession {
  meetingId: number;
  isActive: boolean;
  micOn: boolean;
  cameraOn: boolean;
  aiTranscription: boolean;
  startedAt?: string;
}
