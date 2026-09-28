"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";

import WorkspaceGrid, {
  WorkspaceCardList,
} from "@/app/components/workspace/WorkspaceGrid";
import MembersTable from "@/app/components/workspace/MembersTable";
import Modal from "@/app/components/ui/Modal";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";

export default function WorkspacePage() {
  const { workspaces, createWorkspace } = useApp();
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setError("Workspace name is required.");
      return;
    }
    setSubmitting(true);
    const result = await createWorkspace(name.trim(), description.trim());
    setSubmitting(false);
    if (result) {
      setError(result);
      return;
    }
    setName("");
    setDescription("");
    setError("");
    setOpen(false);
    showToast("Workspace created");
  };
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
    <div className="w-full space-y-6 overflow-visible">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative max-w-md flex-1">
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
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 text-sm text-white transition hover:bg-blue-700 lg:ml-auto lg:w-auto"
        >
          <Plus size={16} />
          <span className="font-medium">New Workspace</span>
        </button>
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

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Create Workspace">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Workspace Name
            </label>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-11 w-full rounded-full border border-slate-200 px-4 text-sm outline-none focus:border-blue-500"
              placeholder="e.g. Product Team"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Description
            </label>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
              placeholder="What is this workspace for?"
            />
          </div>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full border border-slate-200 py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
            >
              Create
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
