"use client";

import SearchableSelect from "@/app/components/ui/SearchableSelect";
import type { Project } from "@/app/types";

type ProjectSelectProps = {
  projects: Project[];
  value: string;
  onChange: (projectId: string) => void;
};

export default function ProjectSelect({
  projects,
  value,
  onChange,
}: ProjectSelectProps) {
  if (projects.length === 0) {
    return (
      <div className="box-border flex h-[52px] min-h-[52px] w-full shrink-0 items-center rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] px-3.5">
        <span className="text-[15px] font-semibold">All Projects</span>
      </div>
    );
  }

  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      searchPlaceholder="Search project..."
      placeholder="Choose project"
      options={[
        {
          value: "all",
          label: "All Projects",
          description: "Every project in this workspace",
        },
        ...projects.map((item) => ({
          value: String(item.id),
          label: item.title,
          description: item.status,
        })),
      ]}
    />
  );
}
