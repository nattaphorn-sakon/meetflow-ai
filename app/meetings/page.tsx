import MeetingHeader from "@/app/components/meetings/MeetingHeader";
import MeetingContent from "@/app/components/meetings/MeetingContent";

export default function MeetingsPage() {
  return (
    <div className="w-full space-y-8">
      <MeetingHeader />

      <MeetingContent />
    </div>
  );
}