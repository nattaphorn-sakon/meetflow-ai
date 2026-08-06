"use client";

import { useState } from "react";

import SearchMeetings from "./SearchMeetings";
import MeetingFilters from "./MeetingFilters";
import MeetingGrid from "./MeetingGrid";

export default function MeetingContent() {
  const [filter, setFilter] = useState<"Upcoming" | "Past">(
  "Upcoming"
);

  return (
    <>
      <div className="flex items-center gap-6">
        <SearchMeetings />

        <MeetingFilters
          filter={filter}
          setFilter={setFilter}
        />
      </div>

      <div className="mt-6">
        <MeetingGrid filter={filter} />
      </div>
    </>
  );
}