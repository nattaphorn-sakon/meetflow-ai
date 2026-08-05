"use client";

import { useMeetings } from "@/app/context/MeetingContext";
import MeetingCard from "./MeetingCard";

type MeetingGridProps = {
  filter: "Upcoming" | "Past";
};

export default function MeetingGrid({
  filter,
}: MeetingGridProps) {
  const { meetings } = useMeetings();

  const filteredMeetings = meetings.filter(
    (meeting) => meeting.status === filter
  );

  return (
    <div className="space-y-5">
      {filteredMeetings.map((meeting) => (
        <MeetingCard
          key={meeting.id}
          id={meeting.id}
          title={meeting.title}
          date={meeting.date}
          time={meeting.time}
          duration={meeting.duration}
          people={meeting.people}
          project={meeting.project}
          ai={meeting.ai}
          status={meeting.status}
          members={meeting.members}
        />
      ))}
    </div>
  );
}