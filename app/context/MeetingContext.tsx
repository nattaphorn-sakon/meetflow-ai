"use client";

import {
  createContext,
  useContext,
  useState,
  ReactNode,
} from "react";

import { meetings as initialMeetings } from "@/app/data/meetings";

export type Meeting = {
  id: number;
  title: string;
  date: string;
  time: string;
  duration: string;
  people: number;
  project: string;
  ai: boolean;
  status: string;
  members: {
    initials: string;
    color: string;
  }[];
};

type MeetingContextType = {
  meetings: Meeting[];
  addMeeting: (meeting: Meeting) => void;
};

const MeetingContext =
  createContext<MeetingContextType | null>(null);

export function MeetingProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [meetings, setMeetings] =
    useState<Meeting[]>(initialMeetings);

  function addMeeting(meeting: Meeting) {
    setMeetings((prev) => [meeting, ...prev]);
  }

  return (
    <MeetingContext.Provider
      value={{
        meetings,
        addMeeting,
      }}
    >
      {children}
    </MeetingContext.Provider>
  );
}

export function useMeetings() {
  const context = useContext(MeetingContext);

  if (!context) {
    throw new Error(
      "useMeetings must be used inside MeetingProvider"
    );
  }

  return context;
}