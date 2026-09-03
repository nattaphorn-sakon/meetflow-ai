"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/app/context/AuthContext";
import {
  loadActiveWorkspaceId,
  saveActiveWorkspaceId,
} from "@/app/lib/storage";
import { workspaceNumericId } from "@/app/lib/workspace";
import type { Workspace } from "@/app/types";

export type ActiveWorkspaceValue = {
  activeWorkspaceId: string;
  activeWorkspace: Workspace | undefined;
  workspaceNumericId: number | undefined;
  selectionReady: boolean;
  setActiveWorkspace: (id: string) => void;
};

const ActiveWorkspaceContext = createContext<ActiveWorkspaceValue | null>(null);

export function usePersistedWorkspaceSelection() {
  const { user } = useAuth();
  const [activeWorkspaceId, setActiveWorkspaceId] = useState("");
  const [selectionReady, setSelectionReady] = useState(false);
  const idRef = useRef("");

  useEffect(() => {
    if (!user) {
      setActiveWorkspaceId("");
      idRef.current = "";
      setSelectionReady(true);
      return;
    }
    const stored = loadActiveWorkspaceId(user.userId);
    idRef.current = stored;
    setActiveWorkspaceId(stored);
    setSelectionReady(true);
  }, [user]);

  const setActiveWorkspace = useCallback(
    (id: string) => {
      idRef.current = id;
      setActiveWorkspaceId(id);
      if (user) saveActiveWorkspaceId(user.userId, id);
    },
    [user]
  );

  const reconcileWorkspaces = useCallback(
    (nextWorkspaces: Workspace[]) => {
      const valid = nextWorkspaces.filter((item) => workspaceNumericId(item));
      if (valid.length === 0) {
        idRef.current = "";
        setActiveWorkspaceId("");
        if (user) saveActiveWorkspaceId(user.userId, "");
        return "";
      }
      const current = idRef.current;
      if (current && valid.some((item) => item.id === current)) {
        return current;
      }
      const next = valid[0].id;
      idRef.current = next;
      setActiveWorkspaceId(next);
      if (user) saveActiveWorkspaceId(user.userId, next);
      return next;
    },
    [user]
  );

  return {
    activeWorkspaceId,
    selectionReady,
    setActiveWorkspace,
    reconcileWorkspaces,
  };
}

export function ActiveWorkspaceProvider({
  value,
  children,
}: {
  value: ActiveWorkspaceValue;
  children: ReactNode;
}) {
  return (
    <ActiveWorkspaceContext.Provider value={value}>
      {children}
    </ActiveWorkspaceContext.Provider>
  );
}

export function useActiveWorkspace() {
  const context = useContext(ActiveWorkspaceContext);
  if (!context) {
    throw new Error("useActiveWorkspace must be used within ActiveWorkspaceProvider");
  }
  return context;
}
