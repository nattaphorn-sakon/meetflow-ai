"use client";

import { useEffect, useState } from "react";
import StatsCard from "@/app/components/dashboard/StatsCard";
import WeeklyChart from "@/app/components/dashboard/WeeklyChart";
import CalendarCard from "@/app/components/dashboard/CalendarCard";
import RecentMeetings from "@/app/components/dashboard/RecentMeetings";
import Activity from "@/app/components/dashboard/Activity";
import UpcomingDeadlines from "@/app/components/dashboard/UpcomingDeadlines";
import { Folder, Video, CheckSquare, TrendingUp } from "lucide-react";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { api, type DashboardDto } from "@/app/lib/api";
import { workspaceNumericId } from "@/app/lib/workspace";

const emptyDashboard: DashboardDto = {
  totalProjects: 0,
  activeProjects: 0,
  totalMeetings: 0,
  upcomingMeetings: 0,
  totalTasks: 0,
  completedTasks: 0,
  completionRate: 0,
  weeklyActivity: [
    { day: "Mon", date: "", meetings: 0, tasks: 0 },
    { day: "Tue", date: "", meetings: 0, tasks: 0 },
    { day: "Wed", date: "", meetings: 0, tasks: 0 },
    { day: "Thu", date: "", meetings: 0, tasks: 0 },
    { day: "Fri", date: "", meetings: 0, tasks: 0 },
    { day: "Sat", date: "", meetings: 0, tasks: 0 },
    { day: "Sun", date: "", meetings: 0, tasks: 0 },
  ],
  todayMeetings: [],
  recentMeetings: [],
  activities: [],
  upcomingDeadlines: [],
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { activeWorkspace } = useApp();
  const [data, setData] = useState<DashboardDto>(emptyDashboard);
  const [loadError, setLoadError] = useState("");
  const workspaceId = workspaceNumericId(activeWorkspace);

  useEffect(() => {
    if (!workspaceId) {
      setData(emptyDashboard);
      return;
    }
    let cancelled = false;
    void api.dashboard(workspaceId).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) {
        setData(result.data);
        setLoadError("");
        return;
      }
      setData(emptyDashboard);
      setLoadError(result.message || "Unable to load dashboard.");
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-[#111827]">
          Good morning, {user?.firstName || "there"}
        </h1>
        <p className="mt-1 text-l text-gray-500">
          {data.upcomingMeetings} meetings scheduled
        </p>
      </div>

      {loadError ? (
        <p className="text-sm text-red-600">Unable to load dashboard.</p>
      ) : null}

      <div className="grid grid-cols-4 gap-6">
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

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <WeeklyChart data={data.weeklyActivity} />
        </div>
        <CalendarCard todayMeetings={data.todayMeetings} />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <RecentMeetings meetings={data.recentMeetings} />
        </div>
        <Activity items={data.activities} />
      </div>

      <UpcomingDeadlines items={data.upcomingDeadlines} />
    </div>
  );
}
