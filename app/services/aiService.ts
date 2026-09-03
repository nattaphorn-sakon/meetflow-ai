import type { ActionItem, TranscriptEntry } from "@/app/types";
import { createId } from "@/app/lib/ids";

export type AiMeetingResult = {
  transcript: TranscriptEntry[];
  summaryPoints: string[];
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
};

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Frontend mock of the MeetFlow AI pipeline.
 * Swap the body of this function for a real API call later.
 * Do not place API keys in the client.
 */
export async function generateMeetingIntelligence(input: {
  title: string;
  project: string;
  participants: string[];
}): Promise<AiMeetingResult> {
  await wait(900);

  const names = input.participants.length
    ? input.participants
    : ["Sarah Johnson", "Mike Chen", "Emma Wilson"];

  const transcript: TranscriptEntry[] = [
    {
      id: 1,
      name: names[0] ?? "Sarah Johnson",
      time: "0:12",
      text: `Let's kick off ${input.title} and review ${input.project} progress.`,
    },
    {
      id: 2,
      name: names[1] ?? "Mike Chen",
      time: "0:45",
      text: "Engineering is on track for the current sprint, with one blocker on authentication.",
    },
    {
      id: 3,
      name: names[2] ?? names[0] ?? "Emma Wilson",
      time: "1:23",
      text: "Design handoff is ready. We should convert follow-ups into tasks after this call.",
    },
  ];

  return {
    transcript,
    summaryPoints: [
      `Reviewed progress for ${input.project}.`,
      "Discussed remaining blockers and owners.",
      "Agreed to convert action items into tracked tasks.",
    ],
    keyPoints: [
      `${input.title} covered current status and next steps.`,
      "Authentication review is the main remaining blocker.",
      "Release timeline should stay aligned with marketing.",
    ],
    decisions: [
      "Keep the current deadline unless blockers slip further.",
      "Action items will be converted into project tasks.",
    ],
    actionItems: [
      {
        id: createId("ai"),
        text: `Follow up on blockers for ${input.project}`,
        converted: false,
      },
      {
        id: createId("ai"),
        text: "Schedule authentication review with engineering",
        converted: false,
      },
      {
        id: createId("ai"),
        text: "Share meeting recap with participants",
        converted: false,
      },
    ],
  };
}
