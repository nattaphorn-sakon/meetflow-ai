"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/app/context/AuthContext";
import {
  ActiveWorkspaceProvider,
  usePersistedWorkspaceSelection,
} from "@/app/context/ActiveWorkspaceContext";
import { api, type NotificationDto, type ProjectDto, type TaskDto, type WorkspaceDto } from "@/app/lib/api";
import { colorFromName, createId, formatDueLabel, initialsFromName, isoDateOnly } from "@/app/lib/ids";
import { getAvatarColor } from "@/app/lib/avatar";
import { mapMeeting } from "@/app/lib/map-meeting";
import { meetingUiStatusFromRaw, preferMeetingStatus } from "@/app/lib/meeting-status";
import { meetingIdFromNotification } from "@/app/lib/notification-actions";
import { parsePositiveId, workspaceMemberToDirectory, workspaceNumericId } from "@/app/lib/workspace";
import { formatMeetingDate } from "@/app/lib/time";
import { sameUserId, toUserId, uniqueUserIds } from "@/lib/user-id";
import { mapProjectStatusToUi } from "@/lib/project-status";
import { mapTaskPriorityToUi, mapTaskStatusToUi } from "@/lib/task-status";
import type {
  DirectoryMember,
  Meeting,
  NotificationItem,
  Project,
  ProjectMember,
  ProjectStatus,
  Task,
  TaskPriority,
  TaskStatus,
  UserProfile,
  Workspace,
  WorkspaceMember,
} from "@/app/types";

type CreateProjectInput = {
  title: string;
  description: string;
  status: ProjectStatus;
  startDate: string;
  dueDate: string;
  members: ProjectMember[];
};

type CreateTaskInput = {
  title: string;
  description?: string;
  projectId: number;
  assignee: DirectoryMember;
  priority: TaskPriority;
  due: string;
  status?: TaskStatus;
  createdFromMeeting?: string;
  createdFromMeetingId?: number;
};

type CreateMeetingInput = {
  title: string;
  description: string;
  date: string;
  time: string;
  duration: string;
  projectId: number;
  ai: boolean;
  participants: DirectoryMember[];
};

type AppContextValue = {
  ready: boolean;
  loadError: string;
  workspaces: Workspace[];
  workspaceMembers: WorkspaceMember[];
  projects: Project[];
  tasks: Task[];
  meetings: Meeting[];
  notifications: NotificationItem[];
  directory: DirectoryMember[];
  activeWorkspaceId: string;
  activeWorkspace: Workspace | undefined;
  profile: UserProfile;
  unreadCount: number;
  setActiveWorkspace: (id: string) => void;
  ensureActiveWorkspace: (workspaceId: number) => Promise<boolean>;
  refresh: () => Promise<void>;
  createWorkspace: (name: string, description: string) => Promise<string | null>;
  updateWorkspace: (id: string, patch: Partial<Workspace>) => Promise<void>;
  deleteWorkspace: (id: string) => Promise<void>;
  uploadWorkspaceImage: (id: string, file: File) => Promise<string | null>;
  removeWorkspaceImage: (id: string) => Promise<string | null>;
  inviteMember: (
    workspaceId: string,
    user: { user_id: number; full_name: string; email: string }
  ) => Promise<string | null>;
  removeMember: (memberId: string) => Promise<string | null>;
  transferWorkspaceOwner: (memberId: string) => Promise<string | null>;
  membersLoading: boolean;
  workspaceDataLoading: boolean;
  createProject: (input: CreateProjectInput) => Promise<Project>;
  updateProject: (id: number, patch: Partial<Project>) => Promise<void>;
  deleteProject: (id: number) => Promise<void>;
  addProjectMember: (
    projectId: number,
    member: ProjectMember
  ) => Promise<string | null>;
  removeProjectMember: (
    projectId: number,
    userId: number
  ) => Promise<string | null>;
  createTask: (input: CreateTaskInput) => Promise<Task>;
  updateTask: (id: number, patch: Partial<Task>) => Promise<void>;
  deleteTask: (id: number) => Promise<void>;
  createMeeting: (input: CreateMeetingInput) => Promise<Meeting>;
  updateMeeting: (id: number, patch: Partial<Meeting>) => Promise<void>;
  deleteMeeting: (id: number) => Promise<void>;
  addMeeting: (meeting: Meeting) => void;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<string | null>;
  clearNotifications: () => Promise<void>;
  ingestNotification: (row: NotificationDto) => void;
  refreshNotifications: () => Promise<void>;
  acceptWorkspaceInvitation: (invitationId: number) => Promise<string | null>;
  declineWorkspaceInvitation: (invitationId: number) => Promise<string | null>;
  acceptOwnershipTransfer: (transferId: number) => Promise<string | null>;
  declineOwnershipTransfer: (transferId: number) => Promise<string | null>;
  addNotification: (item: Omit<NotificationItem, "id">) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
};

const defaultProfile: UserProfile = {
  firstName: "",
  lastName: "",
  email: "",
  jobTitle: "",
  timezone: "Asia/Bangkok",
  profileImage: null,
};

const AppContext = createContext<AppContextValue | null>(null);

function mapMemberRole(role: string | undefined): WorkspaceMember["role"] {
  return role?.toLowerCase() === "owner" ? "Owner" : "Member";
}

function mapWorkspaceMembers(
  workspaceId: string,
  rows: {
    user_id: number;
    full_name: string;
    email: string;
    member_role?: string;
    profile_image?: string | null;
    status?: string;
  }[]
): WorkspaceMember[] {
  const members: WorkspaceMember[] = [];
  for (const member of rows) {
    const userId = toUserId(member.user_id);
    if (!userId) continue;
    members.push({
      id: String(userId),
      userId,
      workspaceId,
      name: member.full_name,
      email: member.email,
      role: mapMemberRole(member.member_role),
      status:
        member.status && member.status.toLowerCase() !== "active"
          ? "Pending"
          : "Active",
      profileImage: member.profile_image ?? null,
    });
  }
  return members;
}
function mapWorkspace(row: WorkspaceDto): Workspace {
  return {
    id: String(row.workspace_id),
    dbId: row.workspace_id,
    name: row.name,
    description: row.description,
    owner: row.member_role?.toLowerCase() === "owner" ? "Owner" : "Member",
    plan: "",
    memberCount: row.member_count,
    projectCount: row.project_count,
    color: colorFromName(row.name),
    imageUrl: row.image_url ?? null,
  };
}

function mapProject(row: ProjectDto, workspaceName: string): Project {
  const status = mapProjectStatusToUi(row.status);
  return {
    id: row.project_id,
    dbId: row.project_id,
    title: row.title,
    description: row.description,
    status,
    progress: row.progress ?? 0,
    tasks: 0,
    dueDate: isoDateOnly(row.due_date) || "TBD",
    startDate: isoDateOnly(row.start_date) || "TBD",
    workspaceId: String(row.workspace_id),
    workspaceName,
    members: (row.members ?? []).map((member) => ({
      userId: member.user_id,
      name: member.full_name,
      email: member.email,
      role: member.project_role ?? "Member",
      initials: initialsFromName(member.full_name),
      color: getAvatarColor(member.user_id, member.email),
      profileImage: member.profile_image,
    })),
    taskSummary: { todo: 0, inProgress: 0, completed: 0 },
    recentTasks: [],
    meetings: [],
  };
}

function mapTask(row: TaskDto, projectTitle: string): Task {
  const status = mapTaskStatusToUi(row.status);
  const priority = mapTaskPriorityToUi(row.priority);
  const assignee = row.assignee_name ?? "Unassigned";
  return {
    id: row.task_id,
    title: row.title,
    description: row.description,
    project: projectTitle,
    projectId: row.project_id,
    projectColor: "text-blue-600",
    assignee,
    assigneeUserId: row.assigned_to ?? undefined,
    assigneeInitials: initialsFromName(assignee),
    assigneeColor: getAvatarColor(row.assigned_to, assignee),
    assigneeProfileImage: row.assignee_image ?? null,
    priority,
    due: formatDueLabel(row.due_date ?? ""),
    dueDate: isoDateOnly(row.due_date),
    createdAt: row.created_at ?? null,
    status,
    tag: projectTitle,
    tagColor: "bg-blue-50 text-blue-600",
    comments: [],
  };
}

function mapNotification(row: NotificationDto): NotificationItem {
  const type = (
    ["meeting", "task", "clock", "bell", "workspace", "recap"].includes(
      row.ui_type ?? ""
    )
      ? row.ui_type
      : ["meeting", "task", "clock", "bell", "workspace", "recap"].includes(row.type)
        ? row.type
        : "bell"
  ) as NotificationItem["type"];
  return {
    id: String(row.notification_id),
    title: row.title,
    desc: row.description,
    time: row.created_at ?? "",
    isUnread: !row.is_read,
    type,
    eventType: row.type,
    link: row.link ?? undefined,
    actorName: row.actor_name,
    actorImage: row.actor_image,
    actorUserId: row.actor_user_id,
    workspaceId: row.workspace_id,
    workspaceName: row.workspace_name,
    projectId: row.project_id,
    meetingId: meetingIdFromNotification({
      meeting_id: row.meeting_id,
      link: row.link,
    }),
    taskId: row.task_id,
    invitationId: row.invitation_id,
    invitationStatus: row.invitation?.status ?? row.invitation_status,
    invitationCreatedAt: row.invitation?.created_at ?? row.invitation_created_at,
    invitationRespondedAt:
      row.invitation?.responded_at ?? row.invitation_responded_at,
    invitation: row.invitation ?? null,
    ownershipTransferId: row.ownership_transfer_id,
    ownershipTransferStatus:
      row.ownership_transfer?.status ?? row.ownership_transfer_status,
    ownershipTransferCreatedAt:
      row.ownership_transfer?.created_at ?? row.ownership_transfer_created_at,
    ownershipTransferRespondedAt:
      row.ownership_transfer?.responded_at ??
      row.ownership_transfer_responded_at,
    ownership_transfer: row.ownership_transfer ?? null,
    projectName: row.project_name,
    meetingTitle: row.meeting_title,
    taskTitle: row.task_title,
  };
}

function deriveProjects(projects: Project[], tasks: Task[], meetings: Meeting[]): Project[] {
  return projects.map((project) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const todo = projectTasks.filter((task) => task.status === "To Do").length;
    const inProgress = projectTasks.filter((task) => task.status === "In Progress").length;
    const completed = projectTasks.filter((task) => task.status === "Done").length;
    const total = projectTasks.length;
    return {
      ...project,
      tasks: total,
      progress: total === 0 ? project.progress : Math.round((completed / total) * 100),
      taskSummary: { todo, inProgress, completed },
      recentTasks: projectTasks.slice(-3).reverse().map((task) => ({
        title: task.title,
        assignee: task.assignee,
        status: task.status === "Done" ? "Completed" : task.status,
      })),
      meetings: meetings
        .filter((meeting) => meeting.projectId === project.id)
        .slice(0, 4)
        .map((meeting) => ({
          title: meeting.title,
          time: `${formatMeetingDate(meeting.date) || "Date TBD"} • ${meeting.duration}`,
        })),
    };
  });
}

export function AppProvider({ children }: { children: ReactNode }) {
  const { user, ready: authReady } = useAuth();
  const {
    activeWorkspaceId,
    selectionReady,
    setActiveWorkspace: persistWorkspace,
    reconcileWorkspaces,
  } = usePersistedWorkspaceSelection();
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [membersByWorkspace, setMembersByWorkspace] = useState<
    Record<string, WorkspaceMember[]>
  >({});
  const [membersLoading, setMembersLoading] = useState(false);
  const [workspaceDataLoading, setWorkspaceDataLoading] = useState(false);
  const dataRequestRef = useRef(0);
  const lastLoadedWorkspaceRef = useRef<number | undefined>(undefined);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [profile, setProfile] = useState<UserProfile>(defaultProfile);

  const clearWorkspaceData = useCallback(() => {
    setProjects([]);
    setTasks([]);
    setMeetings([]);
    setMembersByWorkspace({});
  }, []);

  const loadScopedData = useCallback(
    async (numericId: number, workspaceName: string) => {
      const requestId = ++dataRequestRef.current;
      lastLoadedWorkspaceRef.current = numericId;
      setMembersLoading(true);
      setWorkspaceDataLoading(true);
      const [pj, mt, tk, members] = await Promise.all([
        api.projects(numericId),
        api.meetings(numericId),
        api.tasks(numericId),
        api.workspaceMembers(numericId),
      ]);
      if (requestId !== dataRequestRef.current) return;
      const failed = [pj, mt, tk, members].filter((item) => !item.ok);
      const nextProjects = (pj.ok ? pj.data ?? [] : []).map((row) =>
        mapProject(row, workspaceName)
      );
      setProjects(nextProjects);
      const projectTitles = new Map(
        nextProjects.map((item) => [item.id, item.title])
      );
      setMeetings(
        (mt.ok ? mt.data ?? [] : []).map((row) =>
          mapMeeting(row, projectTitles.get(row.project_id) ?? "General")
        )
      );
      setTasks(
        (tk.ok ? tk.data ?? [] : []).map((row) =>
          mapTask(row, projectTitles.get(row.project_id) ?? "General")
        )
      );
      setMembersByWorkspace({
        [String(numericId)]: mapWorkspaceMembers(
          String(numericId),
          members.ok ? members.data ?? [] : []
        ),
      });
      setLoadError(failed[0]?.message || "");
      setMembersLoading(false);
      setWorkspaceDataLoading(false);
    },
    [clearWorkspaceData]
  );

  const refresh = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      clearWorkspaceData();
      setNotifications([]);
      setLoadError("");
      setReady(true);
      return;
    }
    const [ws, nt] = await Promise.all([
      api.workspaces(),
      api.notifications(),
    ]);
    if (!ws.ok) {
      setLoadError(ws.message || "Unable to load data.");
      setWorkspaces([]);
      clearWorkspaceData();
      setNotifications([]);
      setReady(true);
      return;
    }
    const nextWorkspaces = (ws.data ?? []).map(mapWorkspace);
    setWorkspaces(nextWorkspaces);
    setLoadError("");
    if (nt.ok) {
      setNotifications((nt.data ?? []).map(mapNotification));
    } else {
      setNotifications([]);
    }
    const resolvedId = reconcileWorkspaces(nextWorkspaces);
    const resolved =
      nextWorkspaces.find((item) => item.id === resolvedId) ??
      nextWorkspaces.find((item) => item.id === activeWorkspaceId);
    const numeric = workspaceNumericId(resolved);
    if (numeric) {
      await loadScopedData(numeric, resolved?.name ?? "Workspace");
    } else {
      clearWorkspaceData();
    }
    if (!nt.ok) {
      setLoadError((current) => current || nt.message || "Unable to load notifications.");
    }
    setReady(true);
  }, [
    activeWorkspaceId,
    clearWorkspaceData,
    loadScopedData,
    reconcileWorkspaces,
    user,
  ]);

  useEffect(() => {
    if (!authReady || !selectionReady) return;
    void refresh();
  }, [authReady, selectionReady, refresh]);

  useEffect(() => {
    if (!user) return;
    setProfile({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      jobTitle: user.jobTitle ?? "",
      timezone: user.timezone || defaultProfile.timezone,
      profileImage: user.profileImage ?? null,
    });
    const liveName = `${user.firstName} ${user.lastName}`.trim();
    const liveId = String(user.userId);
    setMembersByWorkspace((prev) => {
      const next: Record<string, WorkspaceMember[]> = {};
      for (const [key, members] of Object.entries(prev)) {
        next[key] = members.map((member) =>
          sameUserId(member.userId ?? member.id, liveId)
            ? {
                ...member,
                name: liveName,
                email: user.email,
                profileImage: user.profileImage ?? null,
              }
            : member
        );
      }
      return next;
    });
    setProjects((prev) =>
      prev.map((project) => ({
        ...project,
        members: project.members.map((member) =>
          String(member.userId) === liveId
            ? {
                ...member,
                name: liveName,
                email: user.email,
                profileImage: user.profileImage ?? null,
                initials: initialsFromName(liveName),
              }
            : member
        ),
      }))
    );
    setTasks((prev) =>
      prev.map((task) =>
        String(task.assigneeUserId) === liveId
          ? {
              ...task,
              assignee: liveName,
              assigneeInitials: initialsFromName(liveName),
              assigneeProfileImage: user.profileImage ?? null,
            }
          : task
      )
    );
    setMeetings((prev) =>
      prev.map((meeting) => ({
        ...meeting,
        members: meeting.members.map((member) =>
          String(member.userId) === liveId
            ? {
                ...member,
                name: liveName,
                email: user.email,
                profileImage: user.profileImage ?? null,
                initials: initialsFromName(liveName),
              }
            : member
        ),
      }))
    );
  }, [user]);

  const derivedWorkspaces = useMemo(
    () =>
      workspaces.map((item) => ({
        ...item,
        active: item.id === activeWorkspaceId,
      })),
    [workspaces, activeWorkspaceId]
  );

  const activeWorkspace = derivedWorkspaces.find(
    (item) => item.id === activeWorkspaceId
  );
  const activeNumericId = workspaceNumericId(activeWorkspace);

  useEffect(() => {
    if (!user || !selectionReady) return;
    if (!activeNumericId) {
      clearWorkspaceData();
      lastLoadedWorkspaceRef.current = undefined;
      setWorkspaceDataLoading(false);
      return;
    }
    if (lastLoadedWorkspaceRef.current === activeNumericId) return;
    void loadScopedData(activeNumericId, activeWorkspace?.name ?? "Workspace");
  }, [
    activeNumericId,
    activeWorkspace?.name,
    clearWorkspaceData,
    loadScopedData,
    selectionReady,
    user,
  ]);

  const workspaceMembers =
    membersByWorkspace[String(activeNumericId ?? "")] ??
    membersByWorkspace[activeWorkspaceId] ??
    [];

  const derivedProjects = useMemo(
    () => deriveProjects(projects, tasks, meetings),
    [projects, tasks, meetings]
  );

  const directory = useMemo<DirectoryMember[]>(() => {
    return workspaceMembers
      .map(workspaceMemberToDirectory)
      .filter((item): item is DirectoryMember => item !== null);
  }, [workspaceMembers]);

  const unreadCount = notifications.filter((item) => item.isUnread).length;

  const setActiveWorkspace = useCallback(
    (id: string) => {
      if (
        id &&
        workspaces.length > 0 &&
        !workspaces.some((item) => item.id === id)
      ) {
        return;
      }
      if (id === activeWorkspaceId) return;
      dataRequestRef.current += 1;
      lastLoadedWorkspaceRef.current = undefined;
      clearWorkspaceData();
      setWorkspaceDataLoading(true);
      persistWorkspace(id);
    },
    [activeWorkspaceId, clearWorkspaceData, persistWorkspace, workspaces]
  );

  const ensureActiveWorkspace = useCallback(
    async (workspaceId: number) => {
      const id = String(workspaceId);
      let list = workspaces;
      if (!list.some((item) => item.id === id)) {
        const result = await api.workspaces();
        if (!result.ok || !result.data) return false;
        list = result.data.map(mapWorkspace);
        setWorkspaces(list);
      }
      const workspace = list.find((item) => item.id === id);
      if (!workspace) return false;
      if (activeWorkspaceId !== id) {
        persistWorkspace(id);
      }
      if (lastLoadedWorkspaceRef.current === workspaceId && !workspaceDataLoading) {
        return true;
      }
      await loadScopedData(workspaceId, workspace.name);
      return true;
    },
    [
      activeWorkspaceId,
      loadScopedData,
      persistWorkspace,
      workspaceDataLoading,
      workspaces,
    ]
  );

  const createWorkspace = useCallback(
    async (name: string, description: string) => {
      const result = await api.createWorkspace(name, description);
      if (!result.ok || !result.data) return result.message || "Unable to create workspace.";
      persistWorkspace(String(result.data.workspace_id));
      await refresh();
      return null;
    },
    [persistWorkspace, refresh]
  );

  const updateWorkspace = useCallback(
    async (id: string, patch: Partial<Workspace>) => {
      const result = await api.patchWorkspace(Number(id), {
        name: patch.name,
        description: patch.description,
      });
      if (result.ok) await refresh();
    },
    [refresh]
  );

  const deleteWorkspace = useCallback(
    async (id: string) => {
      await api.deleteWorkspace(Number(id));
      await refresh();
    },
    [refresh]
  );

  const applyWorkspaceImage = useCallback((id: string, imageUrl: string | null) => {
    setWorkspaces((prev) =>
      prev.map((item) => (item.id === id ? { ...item, imageUrl } : item))
    );
  }, []);

  const uploadWorkspaceImage = useCallback(
    async (id: string, file: File) => {
      const result = await api.uploadWorkspaceImage(Number(id), file);
      if (!result.ok || !result.data) {
        return result.message || "Unable to upload workspace image.";
      }
      applyWorkspaceImage(id, result.data.image_url ?? null);
      return null;
    },
    [applyWorkspaceImage]
  );

  const removeWorkspaceImage = useCallback(
    async (id: string) => {
      const result = await api.deleteWorkspaceImage(Number(id));
      if (!result.ok) {
        return result.message || "Unable to remove workspace image.";
      }
      applyWorkspaceImage(id, result.data?.image_url ?? null);
      return null;
    },
    [applyWorkspaceImage]
  );

  const inviteMember = useCallback(
    async (
      workspaceId: string,
      member: { user_id: number; full_name: string; email: string }
    ) => {
      const id = parsePositiveId(workspaceId);
      if (!id) return "Please select a workspace.";
      const result = await api.addWorkspaceMember(id, member.user_id);
      if (!result.ok) return result.message || "Unable to add member.";
      await refresh();
      return null;
    },
    [refresh]
  );

  const removeMember = useCallback(
    async (memberId: string) => {
      const id = activeNumericId;
      if (!id) return "Please select a workspace.";
      const memberUserId = parsePositiveId(memberId);
      if (!memberUserId) return "Selected member is invalid.";
      const result = await api.removeWorkspaceMember(id, memberUserId);
      if (!result.ok) {
        return result.message || "Unable to remove member.";
      }
      await refresh();
      return null;
    },
    [activeNumericId, refresh]
  );

  const transferWorkspaceOwner = useCallback(
    async (memberId: string) => {
      const id = activeNumericId;
      if (!id) return "Please select a workspace.";
      const memberUserId = parsePositiveId(memberId);
      if (!memberUserId) return "Selected member is invalid.";
      const result = await api.transferWorkspaceOwner(id, memberUserId);
      if (!result.ok) {
        return result.message || "Unable to transfer ownership.";
      }
      const [ws, members] = await Promise.all([
        api.workspaces(),
        api.workspaceMembers(id),
      ]);
      if (ws.ok && ws.data) {
        setWorkspaces(ws.data.map(mapWorkspace));
      }
      if (members.ok && members.data) {
        setMembersByWorkspace({
          [String(id)]: mapWorkspaceMembers(String(id), members.data ?? []),
        });
      }
      return null;
    },
    [activeNumericId]
  );

  const createProject = useCallback(
    async (input: CreateProjectInput): Promise<Project> => {
      const workspaceId = activeNumericId;
      if (!workspaceId) {
        throw new Error("Please select a workspace.");
      }
      const memberIds = input.members.map((member) => member.userId);
      if (
        memberIds.some(
          (id) => typeof id !== "number" || !Number.isInteger(id) || id <= 0
        )
      ) {
        throw new Error("Selected member is invalid.");
      }
      const toDate = (value: string) => {
        const next = value.trim();
        return !next || next === "TBD" ? null : next;
      };
      const result = await api.createProject({
        workspace_id: workspaceId,
        title: input.title,
        description: input.description,
        status: input.status,
        start_date: toDate(input.startDate),
        due_date: toDate(input.dueDate),
        member_ids: memberIds as number[],
      });
      if (!result.ok || !result.data) {
        const message = result.message || "Unable to create project.";
        if (/too small|expected number/i.test(message)) {
          throw new Error("Unable to create project.");
        }
        throw new Error(message);
      }
      await refresh();
      return mapProject(result.data, activeWorkspace?.name ?? "Workspace");
    },
    [activeNumericId, activeWorkspace?.name, refresh]
  );

  const updateProject = useCallback(
    async (id: number, patch: Partial<Project>) => {
      const result = await api.patchProject(id, {
        title: patch.title,
        description: patch.description,
        status: patch.status,
        due_date: Object.prototype.hasOwnProperty.call(patch, "dueDate")
          ? isoDateOnly(patch.dueDate) || null
          : undefined,
      });
      if (!result.ok) {
        throw new Error(result.message || "Unable to update project.");
      }
      await refresh();
    },
    [refresh]
  );

  const deleteProject = useCallback(
    async (id: number) => {
      await api.deleteProject(id);
      await refresh();
    },
    [refresh]
  );

  const addProjectMember = useCallback(
    async (projectId: number, member: ProjectMember) => {
      if (!member.userId) return "User not found";
      const result = await api.addProjectMember(projectId, member.userId);
      if (!result.ok) return result.message || "Unable to add member.";
      await refresh();
      return null;
    },
    [refresh]
  );

  const removeProjectMember = useCallback(
    async (projectId: number, userId: number) => {
      if (!userId) return "User not found";
      const result = await api.removeProjectMember(projectId, userId);
      if (!result.ok) return result.message || "Unable to remove member.";
      await refresh();
      return null;
    },
    [refresh]
  );

  const createTask = useCallback(
    async (input: CreateTaskInput): Promise<Task> => {
      const result = await api.createTask({
        project_id: input.projectId,
        title: input.title,
        description: input.description,
        status: input.status,
        priority: input.priority,
        assigned_to: input.assignee.userId,
        due_date:
          input.due?.trim() && input.due !== "TBD" ? input.due.trim() : null,
      });
      if (!result.ok || !result.data) {
        throw new Error(result.message || "Unable to create task.");
      }
      await refresh();
      const project = projects.find((item) => item.id === input.projectId);
      return mapTask(result.data, project?.title ?? "General");
    },
    [projects, refresh]
  );

  const updateTask = useCallback(
    async (id: number, patch: Partial<Task>) => {
      if (patch.status || patch.dueDate !== undefined || patch.priority) {
        setTasks((prev) =>
          prev.map((task) => {
            if (task.id !== id) return task;
            const next = { ...task, ...patch };
            if (patch.status) next.status = mapTaskStatusToUi(patch.status);
            if (patch.priority) next.priority = mapTaskPriorityToUi(patch.priority);
            if (patch.dueDate !== undefined) {
              next.dueDate = patch.dueDate ?? "";
              next.due = formatDueLabel(patch.dueDate ?? "");
            }
            return next;
          })
        );
      }
      try {
        const result = await api.patchTask(id, {
          title: patch.title,
          status: patch.status,
          priority: patch.priority,
          description: patch.description,
          assigned_to: Object.prototype.hasOwnProperty.call(patch, "assigneeUserId")
            ? patch.assigneeUserId
            : undefined,
          due_date: Object.prototype.hasOwnProperty.call(patch, "dueDate")
            ? patch.dueDate && patch.dueDate !== "TBD"
              ? patch.dueDate
              : null
            : undefined,
        });
        if (!result.ok) {
          throw new Error(result.message || "Unable to update task.");
        }
      } finally {
        await refresh();
      }
    },
    [refresh]
  );

  const deleteTask = useCallback(
    async (id: number) => {
      const result = await api.deleteTask(id);
      if (!result.ok) {
        throw new Error(result.message || "Unable to delete task.");
      }
      await refresh();
    },
    [refresh]
  );

  const createMeeting = useCallback(
    async (input: CreateMeetingInput): Promise<Meeting> => {
      const currentUserId = toUserId(user?.userId) ?? toUserId(user?.id);
      const participantIds = uniqueUserIds(
        input.participants.map((member) => member.userId ?? member.id)
      );
      console.info("[CREATE MEETING]", {
        currentUserId,
        participantIds,
        title: input.title,
      });
      const inviteeIds = participantIds.filter(
        (id) => !sameUserId(id, currentUserId)
      );
      console.info("[VALIDATION]", {
        creatorId: currentUserId,
        inviteeIds,
      });
      if (inviteeIds.length === 0) {
        throw new Error("Select at least one participant other than yourself.");
      }
      const result = await api.createMeeting({
        project_id: input.projectId,
        title: input.title,
        description: input.description,
        meeting_date: input.date,
        start_time: input.time,
        duration: input.duration,
        participant_ids: inviteeIds,
        ai_enabled: input.ai,
      });
      if (!result.ok || !result.data) {
        throw new Error(result.message || "Unable to create meeting.");
      }
      const createdId = Number(result.data.meeting_id);
      if (!Number.isInteger(createdId) || createdId <= 0) {
        throw new Error("Meeting was saved but the server did not return an ID.");
      }
      const project = projects.find((item) => item.id === input.projectId);
      const mapped = mapMeeting(
        result.data,
        project?.title ?? "General"
      );
      setMeetings((prev) => [
        mapped,
        ...prev.filter((item) => item.id !== mapped.id),
      ]);
      const workspaceId =
        Number(result.data.workspace_id) ||
        parsePositiveId(project?.workspaceId);
      if (workspaceId) {
        persistWorkspace(String(workspaceId));
        await loadScopedData(
          workspaceId,
          project?.workspaceName ?? "Workspace"
        );
      } else {
        await refresh();
      }
      setMeetings((prev) =>
        prev.some((item) => item.id === mapped.id)
          ? prev
          : [mapped, ...prev]
      );
      return mapped;
    },
    [loadScopedData, persistWorkspace, projects, refresh, user]
  );

  const updateMeeting = useCallback(
    async (id: number, patch: Partial<Meeting>) => {
      setMeetings((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, ...patch } : item
        )
      );
      const result = await api.patchMeeting(id, {
        title: patch.title,
        description: patch.description,
        notes: patch.notes,
        status: patch.status,
        ai_enabled: patch.ai,
      });
      if (!result.ok || !result.data) {
        await refresh();
        throw new Error(result.message || "Unable to update meeting.");
      }
      await refresh();
    },
    [refresh]
  );

  const deleteMeeting = useCallback(
    async (id: number) => {
      await api.deleteMeeting(id);
      await refresh();
    },
    [refresh]
  );

  const addMeeting = useCallback((meeting: Meeting) => {
    setMeetings((prev) => {
      const existing = prev.find((item) => item.id === meeting.id);
      if (existing) {
        return prev.map((item) =>
          item.id === meeting.id
            ? {
                ...meeting,
                status: meetingUiStatusFromRaw(
                  preferMeetingStatus(item.status, meeting.status)
                ),
              }
            : item
        );
      }
      return [meeting, ...prev];
    });
  }, []);

  const markNotificationRead = useCallback(
    async (id: string) => {
      await api.readNotification(Number(id));
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, isUnread: false } : item))
      );
    },
    []
  );

  const markAllNotificationsRead = useCallback(async () => {
    await api.readAllNotifications();
    setNotifications((prev) => prev.map((item) => ({ ...item, isUnread: false })));
  }, []);

  const deleteNotification = useCallback(async (id: string) => {
    const result = await api.deleteNotification(Number(id));
    if (!result.ok) return result.message || "Could not delete notification.";
    setNotifications((prev) => prev.filter((item) => item.id !== id));
    return null;
  }, []);

  const clearNotifications = useCallback(async () => {
    await Promise.all(
      notifications.map((item) => api.deleteNotification(Number(item.id)))
    );
    setNotifications([]);
  }, [notifications]);

  const ingestNotification = useCallback((row: NotificationDto) => {
    const mapped = mapNotification(row);
    setNotifications((prev) => {
      if (prev.some((item) => item.id === mapped.id)) return prev;
      return [mapped, ...prev];
    });
  }, []);

  const refreshNotifications = useCallback(async () => {
    const nt = await api.notifications();
    if (nt.ok && nt.data) {
      setNotifications(nt.data.map(mapNotification));
    }
  }, []);

  const patchInvitation = useCallback(
    (invitationId: number, status: "accepted" | "declined") => {
      const respondedAt = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) =>
          item.invitationId === invitationId
            ? {
                ...item,
                invitationStatus: status,
                invitationRespondedAt: respondedAt,
                invitation: item.invitationId
                  ? {
                      invitation_id: item.invitationId,
                      status,
                      responded_at: respondedAt,
                      created_at: item.invitationCreatedAt ?? null,
                    }
                  : item.invitation,
              }
            : item
        )
      );
    },
    []
  );

  const invitationError = (message?: string) =>
    message || "Something went wrong.";

  const acceptWorkspaceInvitation = useCallback(
    async (invitationId: number) => {
      const result = await api.acceptWorkspaceInvitation(invitationId);
      if (!result.ok) return invitationError(result.message);
      patchInvitation(invitationId, "accepted");
      await refresh();
      return null;
    },
    [patchInvitation, refresh]
  );

  const declineWorkspaceInvitation = useCallback(
    async (invitationId: number) => {
      const result = await api.declineWorkspaceInvitation(invitationId);
      if (!result.ok) return invitationError(result.message);
      patchInvitation(invitationId, "declined");
      await refreshNotifications();
      return null;
    },
    [patchInvitation, refreshNotifications]
  );

  const patchOwnershipTransfer = useCallback(
    (transferId: number, status: "accepted" | "declined") => {
      const respondedAt = new Date().toISOString();
      setNotifications((prev) =>
        prev.map((item) =>
          item.ownershipTransferId === transferId
            ? {
                ...item,
                ownershipTransferStatus: status,
                ownershipTransferRespondedAt: respondedAt,
                ownership_transfer: item.ownershipTransferId
                  ? {
                      ownership_transfer_id: item.ownershipTransferId,
                      status,
                      responded_at: respondedAt,
                      created_at: item.ownershipTransferCreatedAt ?? null,
                    }
                  : item.ownership_transfer,
              }
            : item
        )
      );
    },
    []
  );

  const acceptOwnershipTransfer = useCallback(
    async (transferId: number) => {
      const result = await api.acceptOwnershipTransfer(transferId);
      if (!result.ok) return invitationError(result.message);
      patchOwnershipTransfer(transferId, "accepted");
      await refresh();
      return null;
    },
    [patchOwnershipTransfer, refresh]
  );

  const declineOwnershipTransfer = useCallback(
    async (transferId: number) => {
      const result = await api.declineOwnershipTransfer(transferId);
      if (!result.ok) return invitationError(result.message);
      patchOwnershipTransfer(transferId, "declined");
      await refreshNotifications();
      return null;
    },
    [patchOwnershipTransfer, refreshNotifications]
  );

  const addNotification = useCallback((item: Omit<NotificationItem, "id">) => {
    setNotifications((prev) => [{ ...item, id: createId("n") }, ...prev]);
  }, []);

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  }, []);

  const value: AppContextValue = {
    ready,
    loadError,
    workspaces: derivedWorkspaces,
    workspaceMembers,
    membersLoading,
    workspaceDataLoading,
    projects: derivedProjects,
    tasks,
    meetings,
    notifications,
    directory,
    activeWorkspaceId,
    activeWorkspace,
    profile,
    unreadCount,
    setActiveWorkspace,
    ensureActiveWorkspace,
    refresh,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    uploadWorkspaceImage,
    removeWorkspaceImage,
    inviteMember,
    removeMember,
    transferWorkspaceOwner,
    createProject,
    updateProject,
    deleteProject,
    addProjectMember,
    removeProjectMember,
    createTask,
    updateTask,
    deleteTask,
    createMeeting,
    updateMeeting,
    deleteMeeting,
    addMeeting,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    clearNotifications,
    ingestNotification,
    refreshNotifications,
    acceptWorkspaceInvitation,
    declineWorkspaceInvitation,
    acceptOwnershipTransfer,
    declineOwnershipTransfer,
    addNotification,
    updateProfile,
  };

  return (
    <AppContext.Provider value={value}>
      <ActiveWorkspaceProvider
        value={{
          activeWorkspaceId,
          activeWorkspace,
          workspaceNumericId: activeNumericId,
          selectionReady,
          setActiveWorkspace,
        }}
      >
        {children}
      </ActiveWorkspaceProvider>
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return context;
}

export { initialsFromName };
