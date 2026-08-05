"use client";

import { useState } from "react";
import { notFound } from "next/navigation";
import { projects } from "@/app/data/projects";

import ProjectHero from "@/app/components/ProjectDetail/ProjectHero";
import ProjectProgress from "@/app/components/ProjectDetail/ProjectProgress";
import ProjectTabs from "@/app/components/ProjectDetail/ProjectTabs";
import TaskSummary from "@/app/components/ProjectDetail/TaskSummary";
import RecentTasks from "@/app/components/ProjectDetail/RecentTasks";
import TeamCard from "@/app/components/ProjectDetail/TeamCard";
import UpcomingMeetings from "@/app/components/ProjectDetail/UpcomingMeetings";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const project = projects.find(
    (p) => p.id === Number(id)
  );

  if (!project) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-6">

      <ProjectHero project={project} />

      <ProjectProgress project={project} />

      <ProjectTabs />

      <div className="grid grid-cols-3 gap-6">
  <div className="col-span-2 space-y-6">
    <TaskSummary project={project} />
    <RecentTasks project={project} />
  </div>

  <div className="space-y-6">
    <TeamCard project={project} />
    <UpcomingMeetings project={project} />
  </div>
</div>
    </div>
  );
}