"use client";

import { useMemo } from "react";
import StatsCard from "@/app/components/dashboard/StatsCard";
import WeeklyChart from "@/app/components/dashboard/WeeklyChart";
import CalendarCard from "@/app/components/dashboard/CalendarCard";
import RecentMeetings from "@/app/components/dashboard/RecentMeetings";
import Activity from "@/app/components/dashboard/Activity";
import UpcomingDeadlines from "@/app/components/dashboard/UpcomingDeadlines";
import { Folder, Video, CheckSquare, TrendingUp } from "lucide-react";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import {
  buildLiveDashboard,
  meetingDatesThisMonth,
} from "@/app/lib/dashboard-live";
import { workspaceNumericId } from "@/app/lib/workspace";

export default function DashboardPage() {
  const { user } = useAuth();
  const {
    activeWorkspace,
    projects,
    tasks,
    meetings,
    notifications,
    workspaceDataLoading,
  } = useApp();
  const workspaceId = workspaceNumericId(activeWorkspace);
  const timeZone = user?.timezone || "Asia/Bangkok";

  const data = useMemo(
    () =>
      buildLiveDashboard({
        projects,
        tasks,
        meetings,
        notifications,
        workspaceId,
        timeZone,
      }),
    [meetings, notifications, projects, tasks, timeZone, workspaceId]
  );
  const meetingDays = useMemo(
    () => meetingDatesThisMonth(meetings, timeZone),
    [meetings, timeZone]
  );
  const workspaceActivity = useMemo(
    () =>
      notifications.filter(
        (item) => !workspaceId || !item.workspaceId || item.workspaceId === workspaceId
      ),
    [notifications, workspaceId]
  );

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111827] sm:text-3xl">
          Good morning, {user?.firstName || "there"}
        </h1>
        <p className="mt-1 text-l text-gray-500">
          {data.upcomingMeetings} meetings scheduled
        </p>
      </div>

      {workspaceDataLoading ? (
        <p className="text-sm text-gray-500">Loading dashboard...</p>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <StatsCard
          icon={Folder}
          value={String(data.totalProjects)}
          title="Total Projects"
          subtitle={`${data.activeProjects} active`}
          bgColor="#EEF4FF"
          iconColor="#2563EB"
        />
        <StatsCard
          icon={Video}
          value={String(data.totalMeetings)}
          title="Total Meetings"
          subtitle={`${data.upcomingMeetings} upcoming`}
          bgColor="#F4EEFF"
          iconColor="#8B5CF6"
        />
        <StatsCard
          icon={CheckSquare}
          value={String(data.totalTasks)}
          title="Total Tasks"
          subtitle="Across all projects"
          bgColor="#FFF7E8"
          iconColor="#F59E0B"
        />
        <StatsCard
          icon={TrendingUp}
          value={String(data.completedTasks)}
          title="Completed Tasks"
          subtitle={`${data.completionRate}% completion`}
          bgColor="#ECFDF3"
          iconColor="#22C55E"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <WeeklyChart data={data.weeklyActivity} timeZone={timeZone} />
        </div>
        <CalendarCard
          todayMeetings={data.todayMeetings}
          meetingDays={meetingDays}
          timeZone={timeZone}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <RecentMeetings meetings={data.recentMeetings} />
        </div>
        <Activity items={workspaceActivity} tasks={tasks} />
      </div>

      <UpcomingDeadlines items={data.upcomingDeadlines} />
    </div>
  );
}
