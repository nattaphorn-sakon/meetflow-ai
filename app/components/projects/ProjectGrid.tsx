"use client";

import ProjectCard from "./ProjectCard";
import NewProjectCard from "./NewProjectCard";
import type { Project } from "@/app/types";

type ProjectGridProps = {
  projects: Project[];
  onNewProject?: () => void;
};

export default function ProjectGrid({ projects, onNewProject }: ProjectGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {projects.map((project) => (
        <ProjectCard
          key={project.id}
          id={project.id}
          title={project.title}
          description={project.description}
          status={project.status}
          progress={project.progress}
          tasks={project.tasks}
          dueDate={project.dueDate}
          members={project.members}
        />
      ))}
      <NewProjectCard onClick={onNewProject} />
    </div>
  );
}
