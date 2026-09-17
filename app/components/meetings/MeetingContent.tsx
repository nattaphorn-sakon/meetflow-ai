"use client";

import { useState } from "react";

import SearchMeetings from "./SearchMeetings";
import MeetingFilters from "./MeetingFilters";
import MeetingGrid from "./MeetingGrid";
import type { MeetingListTab } from "@/app/lib/meeting-status";

export default function MeetingContent() {
  const [filter, setFilter] = useState<MeetingListTab>("All");
  const [query, setQuery] = useState("");

  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:gap-6">
        <SearchMeetings value={query} onChange={setQuery} />
        <MeetingFilters filter={filter} setFilter={setFilter} />
      </div>
      <div className="mt-6">
        <MeetingGrid filter={filter} query={query} />
      </div>
    </>
  );
}
