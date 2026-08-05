"use client";

import { useRouter } from "next/navigation";

import MeetingForm from "@/app/components/meetings/MeetingForm";
import AISummaryCard from "@/app/components/meetings/AISummaryCard";
import MeetingSummaryCard from "@/app/components/meetings/MeetingSummaryCard";
import ParticipantsCard from "@/app/components/meetings/ParticipantsCard";
import AttachmentsCard from "@/app/components/meetings/AttachmentsCard";

export default function NewMeetingPage() {
  const router = useRouter();

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">

      {/* Header */}
      <div className="flex items-center justify-between">

        <div>
          <h1 className="text-3xl font-semibold">
            Schedule Meeting
          </h1>

          <p className="mt-1 text-gray-500">
            Create a new meeting and invite participants
          </p>
        </div>

        <div className="flex gap-3">

          <button
            type="button"
            onClick={() => router.push("/meetings")}
            className="rounded-xl border border-gray-200 px-6 py-3 font-medium hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
  type="button"
  onClick={() => {
    console.log("Create clicked");
    router.push("/meetings/1");
  }}
  className="rounded-xl bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700"
>
  Create Meeting
</button>

        </div>

      </div>

      {/* Content */}

      <div className="grid grid-cols-3 gap-6">

        <div className="col-span-2 space-y-6">
          <MeetingForm />
          <ParticipantsCard />
          <AttachmentsCard />
        </div>

        <div className="space-y-6">
          <AISummaryCard />
          <MeetingSummaryCard />
        </div>

      </div>

    </div>
  );
}