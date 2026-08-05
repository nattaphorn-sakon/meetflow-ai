"use client";

import { meetings } from "@/app/data/meetings";
import ParticipantCard from "./ParticipantCard";

type Meeting = (typeof meetings)[number];

type ParticipantGridProps = {
  meeting: Meeting;
};

export default function ParticipantGrid({ meeting }: ParticipantGridProps) {
  const count = meeting.members.length;

  let gridClass = "grid-cols-1";

  if (count === 2) {
    gridClass = "grid-cols-2";
  } else if (count <= 4) {
    gridClass = "grid-cols-2 grid-rows-2";
  } else if (count <= 6) {
    gridClass = "grid-cols-3 grid-rows-2";
  } else {
    gridClass = "grid-cols-3 grid-rows-3";
  }

  return (
    <div className={`grid h-full w-full gap-3 p-3 ${gridClass}`}>
      {meeting.members.map((member, index) => (
        <ParticipantCard
          key={member.initials}
          name={member.initials}
          color={member.color}
          isSpeaking={index === 0} // สมมติคนแรกพูดอยู่เพื่อให้แสดงขอบฟ้า
        />
      ))}
    </div>
  );
}