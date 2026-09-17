"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import Modal from "@/app/components/ui/Modal";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";

export default function WorkspaceHeader() {
  const { createWorkspace } = useApp();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold text-[#111827] sm:text-3xl">
          Workspaces
        </h1>
        <p className="mt-1 text-base text-[#64748B]">
          Manage your workspaces and team members
        </p>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-12 min-h-11 w-full items-center justify-center rounded-full bg-blue-600 px-7 text-base font-semibold text-white transition hover:bg-blue-700 sm:w-auto"
      >
        <Plus className="mr-2 h-5 w-5" />
        New Workspace
      </button>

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
          {error && <p className="text-sm text-red-600">{error}</p>}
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
