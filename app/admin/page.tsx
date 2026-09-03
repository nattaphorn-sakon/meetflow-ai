import React from 'react';
import Link from "next/link";
import StatsCard from '@/app/components/dashboard/StatsCard'; 
import { Users, ShieldCheck, Activity, Clock } from 'lucide-react';

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">System monitoring and user management</p>
      </div>

      {/* Grid การ์ดสถิติ (รียูส StatsCard ของเพื่อน) */}
      <div className="grid grid-cols-4 gap-6">
        <StatsCard
          icon={Users}
          value="142"
          title="Total Users"
          subtitle="+12% this month"
          bgColor="#EEF4FF"
          iconColor="#2563EB"
        />
        <StatsCard
          icon={Activity}
          value="456"
          title="Meetings This Month"
          subtitle="+18% this month"
          bgColor="#F4EEFF"
          iconColor="#8B5CF6"
        />
        <StatsCard
          icon={ShieldCheck}
          value="312"
          title="AI Summaries"
          subtitle="+24% this month"
          bgColor="#ECFDF5"
          iconColor="#10B981"
        />
        <StatsCard
          icon={Clock}
          value="38m"
          title="Avg. Meeting Length"
          subtitle="-4% this month"
          bgColor="#FEF3C7"
          iconColor="#D97706"
        />
      </div>

      {/* User Management Section */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900">User Management</h2>
            <p className="text-xs text-gray-400 mt-0.5">5 users total</p>
          </div>
          <Link href="/admin/users" className="text-sm font-medium text-blue-600 hover:underline">
            View All
          </Link>
        </div>

        {/* Table */}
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
              {/* User Row 1 */}
              <tr className="hover:bg-gray-50/50 transition-colors">
                <td className="py-4 pl-2 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-xs">
                    SJ
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Sarah Johnson</p>
                    <p className="text-xs text-gray-400">sarah@acme.com</p>
                  </div>
                </td>
                <td className="py-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-600 border border-amber-100">
                    Owner
                  </span>
                </td>
                <td className="py-4 text-gray-500">Jan 5</td>
                <td className="py-4 text-gray-500">42</td>
                <td className="py-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    active
                  </span>
                </td>
                <td className="py-4 text-right pr-2">
                  <Link href="/admin/users" className="text-xs font-medium text-gray-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors">
                    Ban
                  </Link>
                </td>
              </tr>

              {/* User Row 2 */}
              <tr className="hover:bg-gray-50/50 transition-colors">
                <td className="py-4 pl-2 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-xs">
                    MC
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">Mike Chen</p>
                    <p className="text-xs text-gray-400">mike@acme.com</p>
                  </div>
                </td>
                <td className="py-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-600 border border-blue-100">
                    Admin
                  </span>
                </td>
                <td className="py-4 text-gray-500">Jan 12</td>
                <td className="py-4 text-gray-500">28</td>
                <td className="py-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                    active
                  </span>
                </td>
                <td className="py-4 text-right pr-2">
                  <Link href="/admin/users" className="text-xs font-medium text-gray-500 hover:text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors">
                    Ban
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}