"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import ProjectHero from "@/app/components/ProjectDetail/ProjectHero";
import ProjectProgress from "@/app/components/ProjectDetail/ProjectProgress";
import ProjectTabs from "@/app/components/ProjectDetail/ProjectTabs";
import TaskSummary from "@/app/components/ProjectDetail/TaskSummary";
import RecentTasks from "@/app/components/ProjectDetail/RecentTasks";
import TeamCard from "@/app/components/ProjectDetail/TeamCard";
import UpcomingMeetings from "@/app/components/ProjectDetail/UpcomingMeetings";
import ProjectActivity from "@/app/components/ProjectDetail/ProjectActivity";
import CreateTaskModal from "@/app/components/task/CreateTaskModal";
import Modal from "@/app/components/ui/Modal";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { assigneeCandidates } from "@/app/lib/assignee-options";
import WorkspaceMemberPicker from "@/app/components/members/WorkspaceMemberPicker";
import type { ProjectMember } from "@/app/types";

export default function ProjectDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    projects,
    tasks,
    meetings,
    notifications,
    directory,
    membersLoading,
    createTask,
    updateProject,
    addProjectMember,
    removeProjectMember,
    deleteProject,
  } = useApp();
  const { showToast } = useToast();
  const [tab, setTab] = useState("Overview");
  const [taskOpen, setTaskOpen] = useState(false);
  const [memberOpen, setMemberOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);
  const [removeMember, setRemoveMember] = useState<ProjectMember | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const [savingProject, setSavingProject] = useState(false);

  const project = projects.find((item) => item.id === Number(params.id));
  const projectTasks = useMemo(
    () => tasks.filter((task) => task.projectId === project?.id),
    [project?.id, tasks]
  );
  const projectMeetings = useMemo(
    () =>
      meetings.filter(
        (meeting) =>
          meeting.projectId === project?.id || meeting.project === project?.title
      ),
    [meetings, project?.id, project?.title]
  );

  if (!project) {
    return (
      <div>
        <p className="text-gray-500">Project not found.</p>
        <button
          type="button"
          className="mt-4 text-blue-600"
          onClick={() => router.push("/projects")}
        >
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <ProjectHero
        project={project}
        saving={savingProject}
        onStartMeeting={() => router.push("/meetings/new")}
        onEdit={() => router.push("/projects")}
        onDelete={() => setDeleteOpen(true)}
        onSave={async (patch) => {
          setSavingProject(true);
          try {
            await updateProject(project.id, patch);
            showToast("Project updated");
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : "Unable to update project.",
              "error"
            );
            throw error;
          } finally {
            setSavingProject(false);
          }
        }}
      />
      <ProjectProgress project={project} />
      <ProjectTabs value={tab} onChange={setTab} />

      {tab === "Overview" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <TaskSummary project={project} />
            <RecentTasks
              project={project}
              onViewAll={() => setTab("Tasks")}
              onAdd={() => setTaskOpen(true)}
            />
          </div>
          <div className="min-w-0 space-y-6">
            <TeamCard
              project={project}
              onAddMember={() => setMemberOpen(true)}
              onRemoveMember={setRemoveMember}
              removingUserId={removingUserId}
            />
            <UpcomingMeetings
              project={project}
              meetings={projectMeetings}
              onViewAll={() => setTab("Meetings")}
            />
          </div>
        </div>
      )}

      {tab === "Members" && (
        <TeamCard
          project={project}
          onAddMember={() => setMemberOpen(true)}
          onRemoveMember={setRemoveMember}
          removingUserId={removingUserId}
        />
      )}

      {tab === "Meetings" && (
        <UpcomingMeetings
          project={project}
          meetings={projectMeetings}
          onViewAll={() => router.push("/meetings")}
        />
      )}

      {tab === "Tasks" && (
        <RecentTasks
          project={{
            ...project,
            recentTasks: projectTasks.map((task) => ({
              title: task.title,
              assignee: task.assignee,
              status: task.status === "Done" ? "Completed" : task.status,
            })),
          }}
          onViewAll={() => router.push("/tasks")}
          onAdd={() => setTaskOpen(true)}
        />
      )}

      {tab === "Activity" && (
        <ProjectActivity
          projectId={project.id}
          notifications={notifications}
          tasks={projectTasks}
          meetings={projectMeetings}
        />
      )}

      <CreateTaskModal
        isOpen={taskOpen}
        onClose={() => setTaskOpen(false)}
        members={assigneeCandidates(directory, project)}
        onCreateTask={async (task) => {
          if (!task.assignee?.userId) {
            showToast("Select an assignee.", "error");
            return;
          }
          try {
            await createTask({
              title: task.title,
              projectId: project.id,
              assignee: task.assignee,
              priority: task.priority,
              due: task.dueDate,
            });
            showToast("Task added");
          } catch (error) {
            showToast(
              error instanceof Error ? error.message : "Unable to create task.",
              "error"
            );
          }
        }}
      />

      <Modal isOpen={memberOpen} onClose={() => setMemberOpen(false)} title="Add Member">
        <p className="mb-4 text-sm text-gray-500">
          Only members of this workspace can be added to the project.
        </p>
        <WorkspaceMemberPicker
          members={directory}
          selected={[]}
          query={memberQuery}
          onQueryChange={setMemberQuery}
          loading={membersLoading || addingId !== null}
          excludeIds={project.members
            .map((member) => member.userId)
            .filter((id): id is number => Boolean(id))}
          label=""
          onChange={async (next) => {
            const found = next[0];
            if (!found?.userId) return;
            setAddingId(found.userId);
            const result = await addProjectMember(project.id, {
              userId: found.userId,
              name: found.name,
              email: found.email,
              role: "Member",
              initials: found.initials,
              color: found.color,
              profileImage: found.profileImage,
            });
            setAddingId(null);
            if (result) {
              showToast(result, "error");
              return;
            }
            setMemberOpen(false);
            setMemberQuery("");
            showToast("Member added");
          }}
        />
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(removeMember)}
        onClose={() => setRemoveMember(null)}
        confirmLabel="Remove"
        closeOnConfirm={false}
        onConfirm={() => {
          const member = removeMember;
          if (!member?.userId) return;
          const userId = member.userId;
          setRemovingUserId(userId);
          void removeProjectMember(project.id, userId).then((message) => {
            setRemovingUserId(null);
            if (message) {
              showToast(message, "error");
              return;
            }
            setRemoveMember(null);
            showToast("Member removed");
          });
        }}
        title="Remove member?"
        message={`Remove ${removeMember?.name ?? "this member"} from ${project.title}?`}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await deleteProject(project.id);
          showToast("Project deleted");
          router.push("/projects");
        }}
        title="Delete project"
        message={`Delete ${project.title}?`}
      />
    </div>
  );
}
