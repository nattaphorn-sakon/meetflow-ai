"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Users, ShieldCheck, Activity, Clock } from "lucide-react";

import StatsCard from "@/app/components/dashboard/StatsCard";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useToast } from "@/app/components/ui/Toast";
import { apiRequest } from "@/app/lib/api-client";
import {
  adminActivityStatus,
  formatJoinedDate,
  roleBadgeClass,
  type AdminUser,
} from "@/app/lib/admin";

type OverviewResponse = {
  stats: {
    totalUsers: number;
    usersSubtitle: string;
    meetingsThisMonth: number;
    meetingsSubtitle: string;
    aiSummaries: number;
    summariesSubtitle: string;
    avgMeetingLength: string;
    avgSubtitle: string;
  };
  users: AdminUser[];
  userCount: number;
};

export default function AdminDashboardPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    const result = await apiRequest<OverviewResponse>("/api/admin/overview");
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to load admin dashboard", "error");
      setData(null);
      setLoading(false);
      return;
    }
    setData(result.data);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const banUser = async (user: AdminUser) => {
    setBusyId(user.user_id);
    const result = await apiRequest<AdminUser>(`/api/admin/users/${user.user_id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: "inactive" }),
    });
    setBusyId(null);
    if (!result.ok) {
      showToast(result.message || "Unable to ban user", "error");
      return;
    }
    showToast(`${user.full_name} has been banned`);
    void load();
  };

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">System monitoring and user management</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
        <StatsCard
          icon={Users}
          value={loading ? "—" : String(stats?.totalUsers ?? 0)}
          title="Total Users"
          subtitle={loading ? "Loading..." : stats?.usersSubtitle ?? "No change this month"}
          bgColor="#EEF4FF"
          iconColor="#2563EB"
        />
        <StatsCard
          icon={Activity}
          value={loading ? "—" : String(stats?.meetingsThisMonth ?? 0)}
          title="Meetings This Month"
          subtitle={loading ? "Loading..." : stats?.meetingsSubtitle ?? "No change this month"}
          bgColor="#F4EEFF"
          iconColor="#8B5CF6"
        />
        <StatsCard
          icon={ShieldCheck}
          value={loading ? "—" : String(stats?.aiSummaries ?? 0)}
          title="AI Summaries"
          subtitle={loading ? "Loading..." : stats?.summariesSubtitle ?? "No change this month"}
          bgColor="#ECFDF5"
          iconColor="#10B981"
        />
        <StatsCard
          icon={Clock}
          value={loading ? "—" : stats?.avgMeetingLength ?? "0m"}
          title="Avg. Meeting Length"
          subtitle={loading ? "Loading..." : stats?.avgSubtitle ?? "No meetings this month"}
          bgColor="#FEF3C7"
          iconColor="#D97706"
        />
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">User Management</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {loading ? "Loading users..." : `${data?.userCount ?? 0} users total`}
            </p>
          </div>
          <Link href="/admin/users" className="text-sm font-medium text-blue-600 hover:underline">
            View All
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 text-xs font-semibold text-gray-400">
                <th className="pb-3 pl-2">User</th>
                <th className="pb-3">Role</th>
                <th className="pb-3">Joined</th>
                <th className="pb-3">Meetings</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right pr-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              {!loading && (data?.users.length ?? 0) === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-gray-400 text-sm">
                    No users found
                  </td>
                </tr>
              ) : null}
              {(data?.users ?? []).map((user) => (
                <tr key={user.user_id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 pl-2">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        userId={user.user_id}
                        src={user.profile_image}
                        name={user.full_name}
                        email={user.email}
                        profileLink={false}
                        className="h-9 w-9 rounded-full text-xs font-bold text-white"
                      />
                      <div>
                        <p className="font-semibold text-gray-900">{user.full_name}</p>
                        <p className="text-xs text-gray-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border ${roleBadgeClass(user.display_role)}`}
                    >
                      {user.display_role}
                    </span>
                  </td>
                  <td className="py-4 text-gray-500">{formatJoinedDate(user.created_at)}</td>
                  <td className="py-4 text-gray-500">{user.meetings}</td>
                  <td className="py-4">
                    {adminActivityStatus(user) === "banned" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        banned
                      </span>
                    ) : adminActivityStatus(user) === "online" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                        offline
                      </span>
                    )}
                  </td>
                  <td className="py-4 text-right pr-2">
                    {user.display_role !== "Admin" && user.status === "active" ? (
                      <button
                        type="button"
                        disabled={busyId === user.user_id}
                        onClick={() => void banUser(user)}
                        className="text-xs font-medium text-gray-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors disabled:opacity-50"
                      >
                        Ban
                      </button>
                    ) : (
                      <Link
                        href="/admin/users"
                        className="text-xs font-medium text-gray-400 px-2 py-1"
                      >
                        Manage
                      </Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
