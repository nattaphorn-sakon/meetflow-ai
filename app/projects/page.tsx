"use client";

import { useEffect, useMemo, useState } from "react";

import { Plus } from "lucide-react";

import SearchProjects from "@/app/components/projects/SearchProjects";
import ProjectFilters from "@/app/components/projects/ProjectFilters";
import ProjectGrid from "@/app/components/projects/ProjectGrid";
import Modal from "@/app/components/ui/Modal";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import type { DirectoryMember, ProjectStatus } from "@/app/types";
import WorkspaceMemberPicker from "@/app/components/members/WorkspaceMemberPicker";
import { workspaceNumericId } from "@/app/lib/workspace";

export default function ProjectsPage() {
  const { projects, activeWorkspace, directory, membersLoading, createProject, workspaceDataLoading } = useApp();
  const { showToast } = useToast();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    status: "Planning" as ProjectStatus,
    startDate: "",
    dueDate: "",
    memberIds: [] as string[],
  });
  const [selectedMembers, setSelectedMembers] = useState<DirectoryMember[]>([]);
  const [memberQuery, setMemberQuery] = useState("");
  const [error, setError] = useState("");

  const workspaceDbId = workspaceNumericId(activeWorkspace);

  useEffect(() => {
    setSelectedMembers([]);
    setMemberQuery("");
  }, [workspaceDbId]);

  const filtered = useMemo(
    () =>
      projects.filter((project) => {
        const matchesQuery = `${project.title} ${project.description}`
          .toLowerCase()
          .includes(query.toLowerCase());
        const matchesStatus = status === "All" || project.status === status;
        return matchesQuery && matchesStatus;
      }),
    [projects, query, status]
  );

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-4">
        <SearchProjects value={query} onChange={setQuery} />
        <ProjectFilters value={status} onChange={setStatus} />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#2563EB] px-5 text-sm text-white transition hover:bg-blue-700 lg:ml-auto lg:w-auto"
        >
          <Plus size={16} />
          <span className="font-medium">New Project</span>
        </button>
      </div>

      {workspaceDataLoading ? (
        <p className="text-sm text-gray-500">Loading projects...</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-gray-500">No projects yet.</p>
      ) : null}
      <ProjectGrid
        projects={workspaceDataLoading ? [] : filtered}
        onNewProject={() => setOpen(true)}
      />

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title="Create Project"
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!form.title.trim()) {
              setError("Project name is required.");
              return;
            }
            if (!workspaceDbId) {
              setError("Please select a workspace.");
              return;
            }
            setSubmitting(true);
            try {
            const members = selectedMembers.map((member) => ({
              userId: member.userId,
              name: member.name,
              email: member.email,
              role: member.role,
              initials: member.initials,
              color: member.color,
            }));
            const project = await createProject({
              title: form.title.trim(),
              description: form.description.trim(),
              status: form.status,
              startDate: form.startDate || "TBD",
              dueDate: form.dueDate || "TBD",
              members,
            });
            void project;
            setOpen(false);
            setForm({
              title: "",
              description: "",
              status: "Planning",
              startDate: "",
              dueDate: "",
              memberIds: [],
            });
            setSelectedMembers([]);
            setError("");
            showToast("Project created");
            } catch (err) {
              setError(err instanceof Error ? err.message : "Unable to create project.");
            } finally {
            setSubmitting(false);
            }
          }}
          className="space-y-4"
        >
          <input
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Project name"
            className="h-11 w-full rounded-full border px-4 text-sm outline-none"
          />
          <textarea
            value={form.description}
            onChange={(event) =>
              setForm({ ...form, description: event.target.value })
            }
            placeholder="Description"
            rows={3}
            className="w-full rounded-2xl border px-4 py-3 text-sm outline-none"
          />
          <select
            value={form.status}
            onChange={(event) =>
              setForm({ ...form, status: event.target.value as ProjectStatus })
            }
            className="h-11 w-full rounded-full border px-4 text-sm outline-none"
          >
            <option>Planning</option>
            <option>In Progress</option>
            <option>At Risk</option>
            <option>Completed</option>
          </select>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="date"
              value={form.startDate}
              onChange={(event) =>
                setForm({ ...form, startDate: event.target.value })
              }
              className="h-11 w-full rounded-full border px-4 text-sm outline-none"
            />
            <input
              type="date"
              value={form.dueDate}
              onChange={(event) =>
                setForm({ ...form, dueDate: event.target.value })
              }
              className="h-11 w-full rounded-full border px-4 text-sm outline-none"
            />
          </div>
          <div className="space-y-2">
            <WorkspaceMemberPicker
              members={directory}
              selected={selectedMembers}
              onChange={setSelectedMembers}
              query={memberQuery}
              onQueryChange={setMemberQuery}
              loading={membersLoading}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="flex-1 rounded-full border py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !workspaceDbId}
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
