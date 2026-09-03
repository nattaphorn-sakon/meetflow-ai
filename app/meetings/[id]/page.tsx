"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import MeetingHero from "@/app/components/MeetingDetail/MeetingHero";
import MeetingInfo from "@/app/components/MeetingDetail/MeetingInfo";
import ParticipantsCard from "@/app/components/MeetingDetail/ParticipantsCard";
import AttachmentsCard from "@/app/components/MeetingDetail/AttachmentsCard";
import AISummaryCard from "@/app/components/MeetingDetail/AISummaryCard";
import ActivityCard from "@/app/components/MeetingDetail/ActivityCard";
import Modal from "@/app/components/ui/Modal";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { useMeetingById } from "@/app/hooks/useMeetingById";
import type { DirectoryMember } from "@/app/types";

export default function MeetingDetailPage() {
  const params = useParams<{ id: string | string[] }>();
  const router = useRouter();
  const { meeting, loading, missing } = useMeetingById(params.id);
  const {
    projects,
    directory,
    updateMeeting,
    deleteMeeting,
    createTask,
  } = useApp();
  const { showToast } = useToast();
  const [convertItem, setConvertItem] = useState<{ id: string; text: string } | null>(
    null
  );
  const [assigneeId, setAssigneeId] = useState(directory[0]?.id ?? "");
  const [due, setDue] = useState("");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? 1);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const assignee = useMemo(
    () => directory.find((member) => member.id === assigneeId) as DirectoryMember | undefined,
    [assigneeId, directory]
  );

  if (loading) {
    return (
      <div>
        <p className="text-gray-500">Loading meeting...</p>
      </div>
    );
  }

  if (missing || !meeting) {
    return (
      <div>
        <p className="text-gray-500">Meeting not found.</p>
        <button type="button" className="mt-4 text-blue-600" onClick={() => router.push("/meetings")}>
          Back to Meetings
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <MeetingHero
        meeting={meeting}
        onDelete={() => setDeleteOpen(true)}
      />

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <MeetingInfo meeting={meeting} />
          <AttachmentsCard />
          <AISummaryCard
            meeting={meeting}
            onConvert={(item) => {
              setConvertItem(item);
              setProjectId(meeting.projectId ?? projects[0]?.id ?? 1);
            }}
          />
        </div>
        <div className="space-y-6">
          <ParticipantsCard meeting={meeting} />
          <ActivityCard />
        </div>
      </div>

      <Modal
        isOpen={Boolean(convertItem)}
        onClose={() => setConvertItem(null)}
        title="Convert to Task"
      >
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (!convertItem || !assignee) return;
            try {
              const task = await createTask({
                title: convertItem.text,
                projectId,
                assignee,
                priority: "Medium",
                due: due || "TBD",
                createdFromMeeting: meeting.title,
                createdFromMeetingId: meeting.id,
              });
              await updateMeeting(meeting.id, {
                actionItems: (meeting.actionItems ?? []).map((item) =>
                  item.id === convertItem.id
                    ? { ...item, converted: true, taskId: task.id }
                    : item
                ),
              });
              setConvertItem(null);
              showToast("Action item converted to a task");
            } catch (error) {
              showToast(
                error instanceof Error ? error.message : "Unable to convert item.",
                "error"
              );
            }
          }}
          className="space-y-4"
        >
          <p className="text-sm text-slate-600">{convertItem?.text}</p>
          <select
            value={assigneeId}
            onChange={(event) => setAssigneeId(event.target.value)}
            className="h-11 w-full rounded-full border px-4 text-sm"
          >
            {directory.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>
          <select
            value={projectId}
            onChange={(event) => setProjectId(Number(event.target.value))}
            className="h-11 w-full rounded-full border px-4 text-sm"
          >
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
            className="h-11 w-full rounded-full border px-4 text-sm"
          />
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setConvertItem(null)}
              className="flex-1 rounded-full border py-2.5 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 rounded-full bg-blue-600 py-2.5 text-sm font-semibold text-white"
            >
              Convert
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          deleteMeeting(meeting.id);
          showToast("Meeting deleted");
          router.push("/meetings");
        }}
        title="Delete meeting"
        message={`Delete ${meeting.title}?`}
      />
    </div>
  );
}
