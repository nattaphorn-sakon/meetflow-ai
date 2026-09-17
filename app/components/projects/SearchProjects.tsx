"use client";

import { Search } from "lucide-react";

type SearchProjectsProps = {
  value?: string;
  onChange?: (value: string) => void;
};

export default function SearchProjects({ value = "", onChange }: SearchProjectsProps) {
  return (
    <div className="relative w-full max-w-[460px]">
      <Search
        size={20}
        className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400"
      />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder="Search projects..."
        className="h-14 w-full rounded-2xl border border-gray-200 bg-white pl-14 pr-5 text-[16px] outline-none transition focus:border-blue-500"
      />
    </div>
  );
}
