"use client";

import { useEffect, useState } from "react";

import { useApp } from "@/app/context/AppContext";
import { api } from "@/app/lib/api";
import { parseRouteId } from "@/app/lib/ids";
import { mapMeeting } from "@/app/lib/map-meeting";
import { meetingUiStatusFromRaw, preferMeetingStatus } from "@/app/lib/meeting-status";
import type { Meeting } from "@/app/types";

export function useMeetingById(rawId: string | string[] | undefined) {
  const id = parseRouteId(rawId);
  const { meetings, projects, ready, workspaceDataLoading, addMeeting } = useApp();
  const fromList = id
    ? meetings.find((item) => item.id === id || item.dbId === id)
    : undefined;
  const [remote, setRemote] = useState<Meeting | null>(null);
  const [lookup, setLookup] = useState<"loading" | "ok" | "missing">(
    fromList ? "ok" : "loading"
  );

  useEffect(() => {
    if (!id) {
      const timer = window.setTimeout(() => {
        setRemote(null);
        setLookup("missing");
      }, 0);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLookup(fromList ? "ok" : "loading");
      void api.meeting(id).then((result) => {
        if (cancelled) return;
        if (result.ok && result.data && numericMeetingId(result.data.meeting_id) === id) {
          const projectTitle =
            projects.find((project) => project.id === Number(result.data?.project_id))
              ?.title ??
            fromList?.project ??
            "General";
          const mapped = mapMeeting(result.data, projectTitle);
          setRemote((current) => ({
            ...mapped,
            status: meetingUiStatusFromRaw(
              preferMeetingStatus(
                current?.status ?? fromList?.status,
                mapped.status
              )
            ),
          }));
          addMeeting({
            ...mapped,
            status: meetingUiStatusFromRaw(
              preferMeetingStatus(fromList?.status, mapped.status)
            ),
          });
          setLookup("ok");
          return;
        }
        if (result.status === 404 || result.status === 400) {
          setRemote(null);
          setLookup("missing");
          return;
        }
        setLookup(fromList ? "ok" : "missing");
      });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // fromList is used only as a fallback snapshot for the request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const meetingBase = remote ?? fromList ?? null;
  const resolvedProjectTitle = meetingBase?.projectId
    ? projects.find((project) => project.id === meetingBase.projectId)?.title
    : undefined;
  const meeting = meetingBase
    ? {
        ...meetingBase,
        project: resolvedProjectTitle ?? meetingBase.project,
        status: meetingUiStatusFromRaw(
          preferMeetingStatus(fromList?.status, meetingBase.status)
        ),
      }
    : null;
  const loading =
    Boolean(id) &&
    !meeting &&
    (lookup === "loading" || !ready || workspaceDataLoading);

  return {
    id,
    meeting,
    loading,
    missing: !id || (lookup === "missing" && !meeting),
  };
}

function numericMeetingId(value: unknown): number | undefined {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : undefined;
}
