"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import MeetingForm, {
  type MeetingFormValue,
} from "@/app/components/meetings/MeetingForm";
import AISummaryCard from "@/app/components/meetings/AISummaryCard";
import MeetingSummaryCard from "@/app/components/meetings/MeetingSummaryCard";
import ParticipantsCard from "@/app/components/meetings/ParticipantsCard";
import AttachmentsCard from "@/app/components/meetings/AttachmentsCard";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useToast } from "@/app/components/ui/Toast";
import { api } from "@/app/lib/api";
import { sameUserId, toUserId, uniqueUserIds } from "@/lib/user-id";
import type { DirectoryMember } from "@/app/types";

export default function NewMeetingPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { projects, createMeeting, activeWorkspaceId } = useApp();
  const { showToast } = useToast();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(true);
  const [selectedMembers, setSelectedMembers] = useState<DirectoryMember[]>([]);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [form, setForm] = useState<MeetingFormValue>({
    title: "",
    description: "",
    date: "",
    time: "",
    duration: "30 min",
    projectId: 0,
  });
  const currentUserId = toUserId(user?.userId) ?? toUserId(user?.id);

  useEffect(() => {
    setSelectedMembers([]);
  }, [activeWorkspaceId]);

  useEffect(() => {
    setForm((current) => {
      if (projects.some((project) => project.id === current.projectId)) {
        return current;
      }
      return {
        ...current,
        projectId: projects[0]?.id && projects[0].id > 0 ? projects[0].id : 0,
      };
    });
  }, [activeWorkspaceId, projects]);

  const handleCreate = async () => {
    if (!form.title.trim()) {
      setError("Meeting title is required.");
      return;
    }
    if (!form.date) {
      setError("Meeting date is required.");
      return;
    }
    if (!form.time) {
      setError("Meeting time is required.");
      return;
    }
    if (!form.projectId || form.projectId <= 0) {
      setError("Please select a project.");
      return;
    }
    const participantIds = uniqueUserIds(
      selectedMembers.map((member) => member.userId ?? member.id)
    );
    console.info("[CREATE MEETING]", {
      currentUserId,
      participantIds,
      title: form.title.trim(),
    });
    const inviteeIds = participantIds.filter(
      (id) => !sameUserId(id, currentUserId)
    );
    console.info("[VALIDATION]", {
      creatorId: currentUserId,
      inviteeIds,
    });
    if (inviteeIds.length === 0) {
      setError("Select at least one participant other than yourself.");
      return;
    }
    setSubmitting(true);
    try {
      const meeting = await createMeeting({
        title: form.title.trim(),
        description: form.description,
        date: form.date,
        time: form.time,
        duration: form.duration,
        projectId: form.projectId,
        ai: aiEnabled,
        participants: selectedMembers,
      });
      if (!meeting.id) {
        throw new Error("Meeting was saved but the server did not return an ID.");
      }
      const uploads = await Promise.all(
        attachments.map((file) =>
          api.uploadAttachment("meeting", meeting.id, file)
        )
      );
      const failedUploads = uploads.filter((result) => !result.ok);
      showToast(
        failedUploads.length > 0
          ? `Meeting created, but ${failedUploads.length} attachment(s) could not be uploaded.`
          : "Meeting created",
        failedUploads.length > 0 ? "error" : "success"
      );
      router.push(`/meetings/${meeting.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to connect to server"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold sm:text-3xl">Schedule Meeting</h1>
          <p className="mt-1 text-gray-500">
            Create a new meeting and invite participants
          </p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <button
            type="button"
            onClick={() => router.push("/meetings")}
            className="min-h-11 rounded-xl border border-gray-200 px-6 py-3 font-medium hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleCreate}
            className="min-h-11 rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            Create Meeting
          </button>
        </div>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <MeetingForm
            value={form}
            onChange={setForm}
            projects={projects.map((project) => ({
              id: project.id,
              title: project.title,
            }))}
          />
          <ParticipantsCard
            selectedMembers={selectedMembers}
            onMembersChange={setSelectedMembers}
          />
          <AttachmentsCard files={attachments} onChange={setAttachments} />
        </div>
        <div className="min-w-0 space-y-6">
          <AISummaryCard enabled={aiEnabled} onChange={setAiEnabled} />
          <MeetingSummaryCard
            date={form.date}
            time={form.time}
            duration={form.duration}
            people={selectedMembers.length}
            ai={aiEnabled}
          />
        </div>
      </div>
    </div>
  );
}
