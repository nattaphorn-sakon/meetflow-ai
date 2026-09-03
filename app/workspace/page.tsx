"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";

import WorkspaceHeader from "@/app/components/workspace/WorkspaceHeader";
import WorkspaceGrid, {
  WorkspaceCardList,
} from "@/app/components/workspace/WorkspaceGrid";
import MembersTable from "@/app/components/workspace/MembersTable";
import { useApp } from "@/app/context/AppContext";

export default function WorkspacePage() {
  const { workspaces } = useApp();
  const [query, setQuery] = useState("");
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const filtered = useMemo(
    () =>
      workspaces.filter((item) =>
        `${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase())
      ),
    [query, workspaces]
  );

  const onCloseMenu = useCallback(() => {
    setOpenMenuId(null);
  }, []);

  const onToggleMenu = useCallback((id: string) => {
    setOpenMenuId((current) => (current === id ? null : id));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuId(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const menuProps = { openMenuId, onToggleMenu, onCloseMenu };

  return (
    <div className="w-full space-y-8 overflow-visible">
      <WorkspaceHeader />
      <div className="relative max-w-md">
        <Search
          size={16}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search workspaces..."
          className="h-11 w-full rounded-2xl border border-gray-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-blue-500"
        />
      </div>
      {query ? (
        filtered.length === 0 ? (
          <p className="text-sm text-gray-500">No workspaces yet.</p>
        ) : (
          <WorkspaceCardList workspaces={filtered} {...menuProps} />
        )
      ) : workspaces.length === 0 ? (
        <p className="text-sm text-gray-500">No workspaces yet.</p>
      ) : (
        <WorkspaceGrid {...menuProps} />
      )}
      <MembersTable />
    </div>
  );
}
