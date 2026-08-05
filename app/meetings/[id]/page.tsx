import { notFound } from "next/navigation";

import { meetings } from "@/app/data/meetings";

import MeetingHero from "@/app/components/MeetingDetail/MeetingHero";
import MeetingInfo from "@/app/components/MeetingDetail/MeetingInfo";
import ParticipantsCard from "@/app/components/MeetingDetail/ParticipantsCard";
import AttachmentsCard from "@/app/components/MeetingDetail/AttachmentsCard";
import AISummaryCard from "@/app/components/MeetingDetail/AISummaryCard";
import ActivityCard from "@/app/components/MeetingDetail/ActivityCard";

export default async function MeetingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const meeting = meetings.find(
    (meeting) => meeting.id === Number(id)
  );

  if (!meeting) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">

      <MeetingHero meeting={meeting} />

      <div className="grid grid-cols-3 gap-6">

        <div className="col-span-2 space-y-6">
          <MeetingInfo meeting={meeting} />
          <AttachmentsCard />
          <AISummaryCard />
        </div>

        <div className="space-y-6">
          <ParticipantsCard meeting={meeting} />
          <ActivityCard />
        </div>

      </div>

    </div>
  );
}