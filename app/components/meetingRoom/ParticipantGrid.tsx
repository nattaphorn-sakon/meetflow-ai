"use client";

import { meetings } from "@/app/data/meetings";
import ParticipantCard from "./ParticipantCard";

type Meeting = (typeof meetings)[number];

type ParticipantGridProps = {
  meeting: Meeting;
};

export default function ParticipantGrid({
  meeting,
}: ParticipantGridProps) {

  const count = meeting.members.length;

  let gridClass = "";

  if (count === 1) {
    gridClass = "grid-cols-1";
  } else if (count === 2) {
    gridClass = "grid-cols-2";
  } else if (count <= 4) {
    gridClass = "grid-cols-2";
  } else if (count <= 9) {
    gridClass = "grid-cols-3";
  } else {
    gridClass = "grid-cols-4";
  }

  return (
    <div className={`grid h-full gap-4 p-4 ${gridClass}`}>

      {meeting.members.map((member) => (

        <ParticipantCard
          key={member.initials}
          name={member.initials}
          color={member.color}
        />

      ))}

    </div>
  );
}