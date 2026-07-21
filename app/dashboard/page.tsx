import StatsCard from "@/app/components/dashboard/StatsCard";
import WeeklyChart from "@/app/components/dashboard/WeeklyChart";
import CalendarCard from "@/app/components/dashboard/CalendarCard";
import RecentMeetings from "@/app/components/dashboard/RecentMeetings";
import Activity from "@/app/components/dashboard/Activity";
import UpcomingDeadlines from "@/app/components/dashboard/UpcomingDeadlines";
import {
  Folder,
  Video,
  CheckSquare,
  TrendingUp,
} from "lucide-react";

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-[1500px] space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-[#111827]">
          Good morning, Sarah 
        </h1>

        <p className="mt-1 text-l text-gray-500">
          Wednesday, July 9, 2026 • 3 meetings scheduled today
        </p>
      </div>

      <div className="grid grid-cols-4 gap-6">
        <StatsCard
          icon={Folder}
          value="24"
          title="Total Projects"
          subtitle="+3 this month"
          bgColor="#EEF4FF"
          iconColor="#2563EB"
        />

        <StatsCard
          icon={Video}
          value="142"
          title="Total Meetings"
          subtitle="This quarter"
          bgColor="#F4EEFF"
          iconColor="#8B5CF6"
        />

        <StatsCard
          icon={CheckSquare}
          value="86"
          title="Total Tasks"
          subtitle="Across all projects"
          bgColor="#FFF7E8"
          iconColor="#F59E0B"
        />

        <StatsCard
          icon={TrendingUp}
          value="61"
          title="Completed Tasks"
          subtitle="71% completion"
          bgColor="#ECFDF3"
          iconColor="#22C55E"
        />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <WeeklyChart />
        </div>

        <CalendarCard />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <RecentMeetings />
        </div>

        <Activity />
      </div>

      <UpcomingDeadlines />
    </div>
  );
}
