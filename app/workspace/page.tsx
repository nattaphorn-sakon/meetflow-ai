import WorkspaceHeader from "@/app/components/workspace/WorkspaceHeader";
import WorkspaceGrid from "@/app/components/workspace/WorkspaceGrid";
import MembersTable from "@/app/components/workspace/MembersTable";

export default function WorkspacePage() {
  return (
    <div className="space-y-8 p-8">
      <WorkspaceHeader />
      <WorkspaceGrid />
      <MembersTable />
    </div>
  );
}