"use client";

import { useEffect, useState } from "react";
import type { Meeting } from "@/app/types";
import { api, type MeetingTranscriptDto } from "@/app/lib/api";
import UserAvatar from "@/app/components/ui/UserAvatar";

type TranscriptCardProps = {
  meeting: Meeting;
  sessionDate?: string;
};

export default function TranscriptCard({
  meeting,
  sessionDate,
}: TranscriptCardProps) {
  const [transcripts, setTranscripts] = useState<MeetingTranscriptDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void api.meetingTranscripts(meeting.id, sessionDate).then((result) => {
      if (cancelled) return;
      setTranscripts(result.ok && result.data ? result.data : []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [meeting.id, sessionDate]);

  const visibleTranscripts = expanded ? transcripts : transcripts.slice(-3);

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-4 text-xl font-semibold text-gray-900">Transcript</h2>

      {loading ? (
        <p className="text-sm text-gray-500">Loading transcript...</p>
      ) : transcripts.length === 0 ? (
        <p className="text-sm text-gray-500">No transcript yet.</p>
      ) : (
        <div className="space-y-3">
          {visibleTranscripts.map((entry) => (
            <div key={entry.id} className="flex gap-2">
              <UserAvatar
                profileLink={false}
                userId={entry.user_id}
                src={entry.profile_image}
                name={entry.speaker_name}
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-white"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-gray-900">
                  {entry.speaker_name}
                </p>
                <p className="break-words text-sm text-gray-600">{entry.text}</p>
              </div>
            </div>
          ))}

          {transcripts.length > 3 ? (
            <button
              type="button"
              aria-expanded={expanded}
              onClick={() => setExpanded((current) => !current)}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700"
            >
              {expanded ? "Show less" : `View more (${transcripts.length - 3})`}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
