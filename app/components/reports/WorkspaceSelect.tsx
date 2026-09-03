"use client";

import WorkspaceAvatar from "@/app/components/ui/WorkspaceAvatar";
import SearchableSelect from "@/app/components/ui/SearchableSelect";
import type { Workspace } from "@/app/types";

type WorkspaceSelectProps = {
  workspaces: Workspace[];
  value: string;
  onChange: (workspaceId: string) => void;
};

export default function WorkspaceSelect({
  workspaces,
  value,
  onChange,
}: WorkspaceSelectProps) {
  return (
    <SearchableSelect
      value={value}
      onChange={onChange}
      searchPlaceholder="Search workspace..."
      placeholder="Choose workspace"
      options={workspaces.map((item) => ({
        value: item.id,
        label: item.name,
        description: `${item.projectCount} ${item.projectCount === 1 ? "project" : "projects"}`,
        leading: (
          <WorkspaceAvatar
            workspaceId={item.dbId ?? item.id}
            workspaceName={item.name}
            imageUrl={item.imageUrl}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white"
          />
        ),
      }))}
    />
  );
}
