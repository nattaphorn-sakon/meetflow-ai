import ProjectCard from "./ProjectCard";
import NewProjectCard from "./NewProjectCard";
import { projects } from "@/app/data/projects";

export default function ProjectGrid() {
  return (
    <div className="grid grid-cols-3 gap-6">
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
    />
  ))}

  <NewProjectCard />
</div>
  );
}