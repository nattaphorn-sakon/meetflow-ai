import ProjectHeader from "@/app/components/projects/ProjectHeader";
import SearchProjects from "@/app/components/projects/SearchProjects";
import ProjectFilters from "@/app/components/projects/ProjectFilters";
import ProjectGrid from "@/app/components/projects/ProjectGrid";

export default function ProjectsPage() {
  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <ProjectHeader />

      <div className="flex items-center gap-4">
        <SearchProjects />
        <ProjectFilters />
      </div>

      <ProjectGrid />
    </div>
  );
}