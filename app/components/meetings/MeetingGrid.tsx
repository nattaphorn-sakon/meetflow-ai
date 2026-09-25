"use client";

import { useApp } from "@/app/context/AppContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import {
  meetingListTabWithPresence,
  type MeetingListTab,
} from "@/app/lib/meeting-status";
import MeetingCard from "./MeetingCard";

type MeetingGridProps = {
  filter: MeetingListTab;
  query?: string;
};

export default function MeetingGrid({ filter, query = "" }: MeetingGridProps) {
  const { meetings, workspaceDataLoading } = useApp();
  const { activeParticipantCount } = useRealtime();
  const filteredMeetings = meetings.filter((meeting) => {
    const tab = meetingListTabWithPresence(
      meeting,
      activeParticipantCount(meeting.id)
    );
    const statusMatch = filter === "All" || tab === filter;
    const queryMatch = `${meeting.title} ${meeting.project}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return statusMatch && queryMatch;
  });

  if (workspaceDataLoading) {
    return (
      <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-10 text-center text-gray-500">
        Loading meetings...
      </div>
    );
  }

  if (filteredMeetings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-10 text-center text-gray-500">
        No meetings yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {filteredMeetings.map((meeting) => (
        <MeetingCard
          key={meeting.id}
          id={meeting.id}
          title={meeting.title}
          date={meeting.date}
          time={meeting.time}
          endTime={meeting.endTime}
          duration={meeting.duration}
          people={meeting.people}
          project={meeting.project}
          ai={meeting.ai}
          status={meeting.status}
          liveStartedAt={meeting.liveStartedAt}
          liveEndedAt={meeting.liveEndedAt}
          createdBy={meeting.createdBy}
          members={meeting.members}
        />
      ))}
    </div>
  );
}
