"use client";

import { useEffect, useState } from "react";

import { useAuth } from "@/app/context/AuthContext";
import { apiRequest } from "@/app/lib/api-client";
import { getAvatarColor, initialsFromName } from "@/app/lib/avatar";
import type { DirectoryMember } from "@/app/types";

export type SearchUser = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
};

export type MemberSearchScope = "directory" | "workspace";

type SearchResponse = {
  users: SearchUser[];
  exists: boolean;
  in_workspace: boolean | null;
  self?: boolean;
};

export function searchUserToMember(user: SearchUser): DirectoryMember {
  return {
    id: String(user.user_id),
    userId: user.user_id,
    name: user.full_name,
    email: user.email,
    initials: initialsFromName(user.full_name),
    color: getAvatarColor(user.user_id, user.email),
    role: "Member",
    profileImage: user.profile_image,
  };
}

export function useMemberSearch(
  query: string,
  enabled: boolean,
  options?: { scope?: MemberSearchScope; workspaceId?: number }
) {
  const { user } = useAuth();
  const scope = options?.scope ?? "directory";
  const workspaceId = options?.workspaceId;
  const [results, setResults] = useState<SearchUser[]>([]);
  const [selfMatch, setSelfMatch] = useState(false);
  const [notInWorkspace, setNotInWorkspace] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const value = query.trim();
    if (!value) {
      setResults([]);
      setSelfMatch(false);
      setNotInWorkspace(false);
      setError("");
      return;
    }

    if (scope === "workspace" && (!workspaceId || workspaceId <= 0)) {
      setResults([]);
      setSelfMatch(false);
      setNotInWorkspace(false);
      setError("Please select a workspace.");
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      const params = new URLSearchParams({ email: value });
      if (scope === "workspace" && workspaceId && workspaceId > 0) {
        params.set("scope", "workspace");
        params.set("workspace_id", String(workspaceId));
      }
      const result = await apiRequest<SearchResponse | SearchUser[]>(
        `/api/users/search?${params.toString()}`
      );
      setLoading(false);
      if (!result.ok || !result.data) {
        setResults([]);
        setSelfMatch(false);
        setNotInWorkspace(false);
        setError(result.message || "Unable to connect to server");
        return;
      }
      const payload = result.data;
      const users = Array.isArray(payload) ? payload : payload.users ?? [];
      setError("");
      setResults(users);
      const exists = Array.isArray(payload)
        ? payload.length > 0
        : Boolean(payload.exists);
      const inWorkspace = Array.isArray(payload) ? null : payload.in_workspace;
      const self = !Array.isArray(payload) && Boolean(payload.self);
      setNotInWorkspace(
        scope === "workspace" && exists && inWorkspace === false && !self
      );
      setSelfMatch(
        self ||
          Boolean(
            user?.email &&
              user.email.toLowerCase().includes(value.toLowerCase()) &&
              users.length === 0 &&
              inWorkspace !== false
          )
      );
    }, 400);

    return () => window.clearTimeout(timer);
  }, [query, enabled, user?.email, scope, workspaceId]);

  return { results, selfMatch, notInWorkspace, loading, error };
}
