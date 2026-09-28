"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import MeetingHero from "@/app/components/MeetingDetail/MeetingHero";
import MeetingInfo from "@/app/components/MeetingDetail/MeetingInfo";
import ParticipantsCard from "@/app/components/MeetingDetail/ParticipantsCard";
import AttachmentsCard from "@/app/components/MeetingDetail/AttachmentsCard";
import AISummaryCard from "@/app/components/MeetingDetail/AISummaryCard";
import ActivityCard from "@/app/components/MeetingDetail/ActivityCard";
import TranscriptCard from "@/app/components/MeetingDetail/TranscriptCard";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { useMeetingById } from "@/app/hooks/useMeetingById";
import { useAuth } from "@/app/context/AuthContext";
import { api } from "@/app/lib/api";
import { dateKeyInTimeZone } from "@/app/lib/time";

export default function MeetingDetailPage() {
  const params = useParams<{ id: string | string[] }>();
  const router = useRouter();
  const { meeting, loading, missing } = useMeetingById(params.id);
  const { user } = useAuth();
  const { refresh } = useApp();
  const { showToast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [sessionDates, setSessionDates] = useState<string[]>([]);
  const [sessionDate, setSessionDate] = useState("");

  useEffect(() => {
    if (!meeting?.id) return;
    let cancelled = false;
    void api.meetingTranscripts(meeting.id).then((result) => {
      if (cancelled) return;
      const dates = [
        ...new Set(
          (result.data ?? [])
            .map((entry) =>
              entry.created_at
                ? dateKeyInTimeZone(entry.created_at, user?.timezone)
                : ""
            )
            .filter(Boolean)
        ),
      ].sort((left, right) => right.localeCompare(left));
      setSessionDates(dates);
      setSessionDate(dates[0] ?? "");
    });
    return () => {
      cancelled = true;
    };
  }, [meeting?.id, user?.timezone]);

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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          <MeetingInfo meeting={meeting} />
          <AttachmentsCard meeting={meeting} />
          <AISummaryCard
            key={`${meeting.id}-${sessionDate}`}
            meeting={meeting}
            sessionDate={sessionDate || undefined}
            sessionDates={sessionDates}
            onSessionDateChange={setSessionDate}
          />
        </div>
        <div className="min-w-0 space-y-6">
          <ParticipantsCard meeting={meeting} />
          <ActivityCard meeting={meeting} sessionDates={sessionDates} />
          <TranscriptCard
            key={`${meeting.id}-${sessionDate}`}
            meeting={meeting}
            sessionDate={sessionDate || undefined}
          />
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => {
          void (async () => {
            const result = await api.deleteMeeting(meeting.id);
            if (!result.ok) {
              showToast(
                result.message || "You cannot delete this meeting.",
                "error"
              );
              return;
            }
            await refresh();
            showToast("Meeting deleted");
            router.push("/meetings");
          })();
        }}
        title="Delete meeting"
        message={`Delete ${meeting.title}?`}
      />
    </div>
  );
}
