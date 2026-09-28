"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

import TaskHeader from "@/app/components/task/TaskHeader";
import TaskColumn from "@/app/components/task/TaskColumn";
import TaskCard from "@/app/components/task/TaskCard";
import TaskTable from "@/app/components/task/TaskTable";
import StatusSelect from "@/app/components/task/StatusSelect";
import CreateTaskModal from "@/app/components/task/CreateTaskModal";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { assigneeCandidates } from "@/app/lib/assignee-options";
import type { TaskStatus } from "@/app/types";

export default function TasksPage() {
  const {
    tasks,
    directory,
    projects,
    createTask,
    updateTask,
    workspaceDataLoading,
    activeWorkspace,
  } = useApp();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [createProjectId, setCreateProjectId] = useState<number | null>(null);

  const filtered = useMemo(
    () =>
      tasks.filter((task) =>
        `${task.title} ${task.project} ${task.assignee}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      ),
    [searchQuery, tasks]
  );

  const byStatus = (status: TaskStatus) =>
    filtered.filter((task) => task.status === status);

  const selectedProject = useMemo(
    () => projects.find((project) => project.id === createProjectId) ?? null,
    [createProjectId, projects]
  );
  const assigneeMembers = useMemo(
    () => assigneeCandidates(directory, selectedProject),
    [directory, selectedProject]
  );

  const isWorkspaceOwner = activeWorkspace?.owner?.toLowerCase() === "owner";
  const canEditTask = (assigneeUserId?: number | null) =>
    Boolean(
      user?.userId &&
        (isWorkspaceOwner || user.userId === assigneeUserId)
    );

  const openCreateModal = () => {
    if (projects.length === 0) {
      showToast("Create a project first.", "error");
      return;
    }
    setCreateProjectId(projects.length === 1 ? projects[0].id : null);
    setIsModalOpen(true);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-sm">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search tasks..."
            className="h-11 w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-base text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <TaskHeader
          viewMode={viewMode}
          onViewChange={setViewMode}
          onNewTaskClick={openCreateModal}
        />
      </div>

      {workspaceDataLoading ? (
        <p className="text-base text-gray-500">Loading tasks...</p>
      ) : tasks.length === 0 ? (
        <p className="text-base text-gray-500">No tasks yet.</p>
      ) : null}

      {viewMode === "kanban" ? (
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:snap-none sm:gap-6 sm:px-0">
          {(["To Do", "In Progress", "Done"] as const).map((status) => (
            <TaskColumn
              key={status}
              title={status}
              count={byStatus(status).length}
              dotColor={
                status === "To Do"
                  ? "bg-slate-400"
                  : status === "In Progress"
                    ? "bg-blue-500"
                    : "bg-emerald-500"
              }
            >
              {byStatus(status).map((task) => (
                <div key={task.id} className="space-y-2">
                  <TaskCard
                    id={task.id}
                    tag={task.createdFromMeeting ? "Created from Meeting" : task.tag}
                    tagColor={
                      task.createdFromMeeting
                        ? "bg-indigo-50 text-indigo-600"
                        : task.tagColor
                    }
                    title={task.title}
                    priority={task.priority}
                    date={task.due}
                    assigneeInitials={task.assigneeInitials}
                    assigneeColor={task.assigneeColor}
                    assigneeUserId={task.assigneeUserId}
                    assigneeName={task.assignee}
                    assigneeProfileImage={task.assigneeProfileImage}
                  />
                  <StatusSelect
                    size="sm"
                    value={task.status}
                    disabled={!canEditTask(task.assigneeUserId)}
                    onChange={(status) => {
                      if (!canEditTask(task.assigneeUserId)) return;
                      void updateTask(task.id, { status }).catch((error) => {
                        showToast(
                          error instanceof Error
                            ? error.message
                            : "Unable to update task.",
                          "error"
                        );
                      });
                    }}
                  />
                </div>
              ))}
            </TaskColumn>
          ))}
        </div>
      ) : (
        <TaskTable tasks={filtered} />
      )}

      <CreateTaskModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setCreateProjectId(null);
        }}
        members={assigneeMembers}
        projects={projects.map((project) => ({
          id: project.id,
          title: project.title,
        }))}
        projectId={createProjectId}
        onProjectIdChange={(id) => setCreateProjectId(id)}
        onCreateTask={async (newTask) => {
          const projectId = newTask.projectId ?? createProjectId;
          if (!projectId || projectId <= 0) {
            showToast("Select a project.", "error");
            return false;
          }
          if (!newTask.assignee?.userId) {
            showToast("Select an assignee.", "error");
            return false;
          }
          try {
            await createTask({
              title: newTask.title,
              projectId,
              assignee: newTask.assignee,
              priority: newTask.priority,
              due: newTask.dueDate,
            });
            showToast("Task created");
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : "Unable to create task.",
              "error"
            );
            return false;
          }
        }}
      />
    </div>
  );
}
