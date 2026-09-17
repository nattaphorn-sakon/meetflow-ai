"use client";

import { Search } from "lucide-react";

type SearchMeetingsProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export default function SearchMeetings({
  value = "",
  onChange,
}: SearchMeetingsProps) {
  return (
    <div className="relative w-full max-w-[420px]">
      <Search
        size={20}
        className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="Search meetings..."
        className="h-14 w-full rounded-2xl border border-gray-200 bg-white pl-14 pr-4 text-[16px] outline-none transition focus:border-blue-500"
      />
    </div>
  );
}
