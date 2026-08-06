import MeetingHeader from "@/app/components/meetings/MeetingHeader";
import MeetingContent from "@/app/components/meetings/MeetingContent";

export default function MeetingsPage() {
  return (
    <div className="mx-auto max-w-[1500px] space-y-8">
      <MeetingHeader />

      <MeetingContent />
    </div>
  );
}