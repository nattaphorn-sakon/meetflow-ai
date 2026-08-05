import { meetings } from "@/app/data/meetings";

import MeetingHeader from "@/app/components/meetingRoom/MeetingHeader";
import ParticipantGrid from "@/app/components/meetingRoom/ParticipantGrid";
import BottomControls from "@/app/components/meetingRoom/BottomControls";

import { notFound } from "next/navigation";

export default async function MeetingRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const meeting = meetings.find(
    (m) => m.id === Number(id)
  );

  if (!meeting) {
    notFound();
  }

  return (
    <div className="flex h-screen flex-col bg-[#111827]">

      <MeetingHeader meeting={meeting} />

      <div className="flex-1 overflow-hidden">

        <ParticipantGrid meeting={meeting} />

      </div>

      <BottomControls />

    </div>
  );
}