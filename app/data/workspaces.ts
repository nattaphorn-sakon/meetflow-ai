import type { Workspace, WorkspaceMember } from "@/app/types";

export const initialWorkspaces: Workspace[] = [
  {
    id: "ws-1",
    name: "Acme Corp",
    description: "Main company workspace for product and engineering teams.",
    owner: "Owner",
    plan: "Business plan",
    memberCount: 24,
    projectCount: 12,
    color: "bg-blue-600",
    imageUrl: null,
    active: true,
  },
  {
    id: "ws-2",
    name: "Side Project",
    description: "Personal side projects and experiments.",
    owner: "Admin",
    plan: "Free plan",
    memberCount: 3,
    projectCount: 4,
    color: "bg-purple-500",
    imageUrl: null,
  },
  {
    id: "ws-3",
    name: "Personal",
    description: "Individual workspace for personal tasks.",
    owner: "Owner",
    plan: "Free plan",
    memberCount: 1,
    projectCount: 7,
    color: "bg-green-500",
    imageUrl: null,
  },
];

export const initialWorkspaceMembers: WorkspaceMember[] = [
  {
    id: "wm-1",
    workspaceId: "ws-1",
    name: "Sarah Johnson",
    email: "sarah@acme.com",
    role: "Owner",
    status: "Active",
  },
  {
    id: "wm-2",
    workspaceId: "ws-1",
    name: "Michael Chen",
    email: "michael@acme.com",
    role: "Admin",
    status: "Active",
  },
  {
    id: "wm-3",
    workspaceId: "ws-1",
    name: "Emily Davis",
    email: "emily@acme.com",
    role: "Member",
    status: "Pending",
  },
  {
    id: "wm-4",
    workspaceId: "ws-1",
    name: "Alex Wilson",
    email: "alex@acme.com",
    role: "Member",
    status: "Active",
  },
];
