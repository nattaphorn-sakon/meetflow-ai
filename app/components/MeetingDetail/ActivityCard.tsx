"use client";

import { useEffect, useMemo, useState } from "react";

import { useAuth } from "@/app/context/AuthContext";
import {
  api,
  type MeetingActionItemDto,
  type MeetingAiSummaryDto,
} from "@/app/lib/api";
import { formatNotificationStamp } from "@/app/lib/time";
import type { Meeting } from "@/app/types";

type ActivityCardProps = {
  meeting: Meeting;
  sessionDates?: string[];
};

type ActivityItem = {
  id: string;
  title: string;
  detail?: string;
  at: string;
};

function activityTime(value?: string | null) {
  if (!value) return 0;
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function buildActivities(
  meeting: Meeting,
  summaries: MeetingAiSummaryDto[],
  actionItems: MeetingActionItemDto[]
): ActivityItem[] {
  const items: ActivityItem[] = [];

  if (meeting.createdAt) {
    items.push({
      id: `meeting-created-${meeting.id}`,
      title: "Meeting created",
      detail: meeting.creator?.name || undefined,
      at: meeting.createdAt,
    });
  }

  const seenSummaries = new Set<string>();
  summaries.forEach((summary, index) => {
    if (!summary.generated_at || seenSummaries.has(summary.generated_at)) return;
    seenSummaries.add(summary.generated_at);
    items.push({
      id: `ai-summary-${summary.generated_at}-${index}`,
      title: "AI Summary generated",
      at: summary.generated_at,
    });
  });

  actionItems
    .filter((item) => item.converted_task_id)
    .forEach((item) => {
      const at = item.updated_at || item.created_at || "";
      items.push({
        id: `converted-${item.id}`,
        title: "Action item converted to a task",
        detail: item.title,
        at,
      });
    });

  return items.sort((left, right) => activityTime(right.at) - activityTime(left.at));
}

export default function ActivityCard({
  meeting,
  sessionDates = [],
}: ActivityCardProps) {
  const { user } = useAuth();
  const timezone = user?.timezone || "Asia/Bangkok";
  const [summaries, setSummaries] = useState<MeetingAiSummaryDto[]>([]);
  const [actionItems, setActionItems] = useState<MeetingActionItemDto[]>([]);

  useEffect(() => {
    let cancelled = false;
    void api.meetingActionItems(meeting.id).then((result) => {
      if (cancelled || !result.ok || !result.data) return;
      setActionItems(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [meeting.id]);

  useEffect(() => {
    let cancelled = false;
    const requests = sessionDates.length
      ? sessionDates.map((date) => api.meetingSummary(meeting.id, date))
      : [api.meetingSummary(meeting.id)];
    void Promise.all(requests).then((results) => {
      if (cancelled) return;
      setSummaries(
        results.flatMap((result) =>
          result.ok && result.data?.generated_at ? [result.data] : []
        )
      );
    });
    return () => {
      cancelled = true;
    };
  }, [meeting.id, sessionDates.join("|")]);

  const activities = useMemo(
    () => buildActivities(meeting, summaries, actionItems),
    [actionItems, meeting, summaries]
  );
  const countLabel =
    activities.length === 1 ? "1 Activity" : `${activities.length} Activities`;

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">Recent Activity</h2>
      <p className="text-sm font-medium text-gray-500">{countLabel}</p>
      {activities.length === 0 ? (
        <p className="mt-5 text-gray-500">No recent activity yet.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {activities.map((item) => (
            <li key={item.id} className="min-w-0">
              <p className="text-sm font-medium text-gray-900">{item.title}</p>
              {item.detail ? (
                <p className="mt-0.5 break-words text-sm text-gray-500">
                  {item.detail}
                </p>
              ) : null}
              {item.at ? (
                <p className="mt-0.5 text-xs text-gray-400">
                  {formatNotificationStamp(item.at, timezone)}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
