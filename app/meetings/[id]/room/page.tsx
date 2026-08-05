import { meetings } from "@/app/data/meetings";

import MeetingHeader from "@/app/components/meetingRoom/MeetingHeader";
import ParticipantGrid from "@/app/components/meetingRoom/ParticipantGrid";
import BottomControls from "@/app/components/meetingRoom/BottomControls";
import MeetingSidebar from "@/app/components/meetingRoom/MeetingSidebar"; // 👈 1. เพิ่ม Import อันนี้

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
    // 2. ปรับเป็น Flex แนวนอน (flex-row) เต็มจอ
    <div className="flex h-screen w-full bg-[#0b101b] overflow-hidden">

      {/* ฝั่งซ้าย: Header + Grid วิดีโอ + Bottom Controls */}
      <div className="flex flex-1 flex-col h-full overflow-hidden">
        <MeetingHeader meeting={meeting} />

        <div className="flex-1 overflow-hidden">
          <ParticipantGrid meeting={meeting} />
        </div>

        <BottomControls />
      </div>

      {/* ฝั่งขวา: แถบ Sidebar แสดง Transcript / Chat */}
      <MeetingSidebar />

    </div>
  );
}
