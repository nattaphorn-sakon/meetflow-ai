"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import Link from "next/link";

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
        <Link
          href="/meetings/new"
          className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700 lg:ml-auto lg:w-auto"
        >
          <Plus size={16} />
          Schedule Meeting
        </Link>
      </div>
      <div className="mt-6">
        <MeetingGrid filter={filter} query={query} />
      </div>
    </>
  );
}
