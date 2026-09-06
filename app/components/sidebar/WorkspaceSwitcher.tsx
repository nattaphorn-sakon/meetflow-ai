"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown } from "lucide-react";

import WorkspaceAvatar from "@/app/components/ui/WorkspaceAvatar";
import { useApp } from "@/app/context/AppContext";

export default function WorkspaceSwitcher() {
  const { workspaces, activeWorkspace, activeWorkspaceId, setActiveWorkspace } =
    useApp();
  const menuRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const closeMenu = useCallback(() => {
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current?.contains(event.target as Node)) return;
      closeMenu();
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [closeMenu, open]);

  const currentName = activeWorkspace?.name ?? "No workspace";

  return (
    <div ref={menuRef} className="relative px-4 pt-4">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="flex w-full items-center gap-2.5 rounded-xl bg-[var(--mf-subtle)] px-3 py-2 text-left transition hover:bg-gray-100"
      >
        <WorkspaceAvatar
          workspaceId={activeWorkspace?.id}
          workspaceName={activeWorkspace?.name ?? "Workspace"}
          imageUrl={activeWorkspace?.imageUrl}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
        />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-[var(--mf-text)]">
          {currentName}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-gray-400 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Workspaces"
          className="absolute inset-x-4 z-40 mt-1 overflow-hidden rounded-xl border border-[var(--mf-border)] bg-white shadow-lg"
        >
          <div className="max-h-64 overflow-y-auto p-1">
            {workspaces.length === 0 ? (
              <p className="px-3 py-2 text-sm text-gray-500">
                No workspace yet.
              </p>
            ) : (
              workspaces.map((workspace) => {
                const selected = workspace.id === activeWorkspaceId;
                return (
                  <button
                    key={workspace.id}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      setActiveWorkspace(workspace.id);
                      closeMenu();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition ${
                      selected ? "bg-[#EAF1FF]" : "hover:bg-gray-50"
                    }`}
                  >
                    <WorkspaceAvatar
                      workspaceId={workspace.id}
                      workspaceName={workspace.name}
                      imageUrl={workspace.imageUrl}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                    />
                    <span
                      className={`min-w-0 flex-1 truncate text-sm font-medium ${
                        selected ? "text-[#3B5BFF]" : "text-[var(--mf-text)]"
                      }`}
                    >
                      {workspace.name}
                    </span>
                    {selected ? (
                      <Check size={16} className="shrink-0 text-[#3B5BFF]" />
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
          <Link
            href="/workspace"
            onClick={closeMenu}
            className="block border-t border-[var(--mf-border)] px-3 py-2 text-sm font-medium text-[#3B5BFF] hover:bg-blue-50"
          >
            Manage workspaces
          </Link>
        </div>
      ) : null}
    </div>
  );
}
