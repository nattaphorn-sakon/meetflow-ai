"use client";

import { useApp } from "@/app/context/AppContext";
import type { Workspace } from "@/app/types";
import WorkspaceCard from "./WorkspaceCard";

type WorkspaceMenuProps = {
  openMenuId: string | null;
  onToggleMenu: (id: string) => void;
  onCloseMenu: () => void;
};

type WorkspaceCardListProps = WorkspaceMenuProps & {
  workspaces: Workspace[];
};

export function WorkspaceCardList({
  workspaces,
  openMenuId,
  onToggleMenu,
  onCloseMenu,
}: WorkspaceCardListProps) {
  return (
    <div className="grid w-full grid-cols-1 justify-items-stretch gap-6 overflow-visible md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
      {workspaces.map((item) => (
        <WorkspaceCard
          key={item.id}
          id={item.id}
          name={item.name}
          owner={item.owner}
          plan={item.plan}
          members={item.memberCount}
          projects={item.projectCount}
          color={item.color}
          imageUrl={item.imageUrl}
          active={item.active}
          menuOpen={openMenuId === item.id}
          onToggleMenu={() => onToggleMenu(item.id)}
          onCloseMenu={onCloseMenu}
        />
      ))}
    </div>
  );
}

export default function WorkspaceGrid(props: WorkspaceMenuProps) {
  const { workspaces } = useApp();
  return <WorkspaceCardList workspaces={workspaces} {...props} />;
}
