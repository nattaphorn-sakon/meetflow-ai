import { getAvatarColor } from "@/app/lib/avatar";
import { initialsFromName } from "@/app/lib/ids";
import { meetingUiStatusFromRaw } from "@/app/lib/meeting-status";
import type { MeetingDto } from "@/app/lib/api";
import type { Meeting, MeetingStatus } from "@/app/types";

function numericId(value: unknown): number {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : 0;
}

export function meetingUiStatus(
  row: Pick<MeetingDto, "status" | "meeting_date" | "start_time" | "duration">
): MeetingStatus {
  return meetingUiStatusFromRaw(row.status);
}

export function mapMeeting(row: MeetingDto, projectTitle: string): Meeting {
  const id = numericId(row.meeting_id);
  const creator = row.creator
    ? {
        userId: numericId(row.creator.user_id),
        name: row.creator.full_name || "Unknown User",
        profileImage: row.creator.profile_image,
      }
    : null;
  return {
    id,
    dbId: id,
    title: row.title,
    date: row.meeting_date ?? "",
    time: row.start_time ?? "",
    endTime: row.end_time ?? "",
    duration: row.duration ?? "",
    people: row.participants?.length ?? 0,
    project: projectTitle,
    projectId: numericId(row.project_id) || undefined,
    workspaceId: numericId(row.workspace_id) || undefined,
    createdBy: numericId(row.created_by ?? row.creator?.user_id) || undefined,
    createdAt: row.created_at ?? null,
    creator,
    ai: row.ai_enabled,
    status: meetingUiStatus(row),
    liveStartedAt: row.live_started_at,
    liveEndedAt: row.live_ended_at,
    description: row.description,
    notes: row.notes,
    members: (row.participants ?? []).map((member) => ({
      userId: numericId(member.user_id) || undefined,
      initials: initialsFromName(member.full_name || "Unknown User"),
      color: getAvatarColor(member.user_id, member.email),
      name: member.full_name || "Unknown User",
      email: member.email,
      profileImage: member.profile_image,
    })),
  };
}
