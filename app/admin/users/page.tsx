"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Ban, UserCheck, AlertTriangle, X } from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import { useToast } from "@/app/components/ui/Toast";
import { apiRequest } from "@/app/lib/api-client";
import {
  adminActivityStatus,
  formatJoinedDate,
  roleBadgeClass,
  type AdminUser,
} from "@/app/lib/admin";

export default function UserManagementPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"All" | "Online" | "Offline" | "Banned">("All");
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const result = await apiRequest<{ users: AdminUser[] }>("/api/admin/users");
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to load users", "error");
      setUsers([]);
      setLoading(false);
      return;
    }
    setUsers(result.data.users);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(
    () =>
      users.filter((user) => {
        const activity = adminActivityStatus(user);
        const statusLabel =
          activity === "banned" ? "Banned" : activity === "online" ? "Online" : "Offline";
        const matchesStatus = statusFilter === "All" || statusLabel === statusFilter;
        const q = searchTerm.toLowerCase();
        const matchesSearch =
          user.full_name.toLowerCase().includes(q) ||
          user.email.toLowerCase().includes(q);
        return matchesStatus && matchesSearch;
      }),
    [users, searchTerm, statusFilter]
  );

  const handleOpenBanModal = (user: AdminUser) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedUser) return;
    setSaving(true);
    const nextStatus = selectedUser.status === "active" ? "inactive" : "active";
    const result = await apiRequest<AdminUser>(
      `/api/admin/users/${selectedUser.user_id}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      }
    );
    setSaving(false);
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to update user", "error");
      return;
    }
    setUsers((prev) =>
      prev.map((user) =>
        user.user_id === result.data?.user_id ? result.data : user
      )
    );
    showToast(
      nextStatus === "inactive"
        ? `${selectedUser.full_name} has been banned`
        : `${selectedUser.full_name} has been unbanned`
    );
    setIsModalOpen(false);
    setSelectedUser(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage accounts, permissions, and ban status</p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-auto">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 sm:w-64 shadow-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "All" | "Online" | "Offline" | "Banned")
            }
            className="flex w-full items-center gap-2 px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm sm:w-auto"
          >
            <option value="All">All statuses</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
            <option value="Banned">Banned</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-x-auto">
        <table className="w-full min-w-[720px] text-left border-collapse">
          <thead>
            <tr className="bg-gray-50/50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <th className="py-3.5 px-6">User</th>
              <th className="py-3.5 px-6">Role</th>
              <th className="py-3.5 px-6">Joined Date</th>
              <th className="py-3.5 px-6">Meetings</th>
              <th className="py-3.5 px-6">Status</th>
              <th className="py-3.5 px-6 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400 text-sm">
                  Loading users...
                </td>
              </tr>
            ) : filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <tr key={user.user_id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <UserAvatar
                        userId={user.user_id}
                        src={user.profile_image}
                        name={user.full_name}
                        email={user.email}
                        profileLink={false}
                        className="h-10 w-10 rounded-full text-sm font-bold text-white"
                      />
                      <div>
                        <p className="font-semibold text-gray-900">{user.full_name}</p>
                        <p className="text-xs text-gray-400">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${roleBadgeClass(user.display_role)}`}
                    >
                      {user.display_role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-500">
                    {formatJoinedDate(user.created_at, true)}
                  </td>
                  <td className="py-4 px-6 text-gray-500">{user.meetings}</td>
                  <td className="py-4 px-6">
                    {adminActivityStatus(user) === "banned" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        Banned
                      </span>
                    ) : adminActivityStatus(user) === "online" ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Online
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 bg-gray-50 px-2.5 py-1 rounded-full border border-gray-200">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                        Offline
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    {user.display_role !== "Admin" && (
                      <button
                        onClick={() => handleOpenBanModal(user)}
                        className={`p-2 rounded-lg text-xs font-medium transition-colors ${
                          user.status === "active"
                            ? "text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                            : "text-emerald-600 hover:bg-emerald-50"
                        }`}
                        title={user.status === "active" ? "Ban User" : "Unban User"}
                      >
                        {user.status === "active" ? (
                          <Ban className="w-4 h-4" />
                        ) : (
                          <UserCheck className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400 text-sm">
                  {searchTerm
                    ? `No users found matching “${searchTerm}”`
                    : "No users found"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-100">
            <div className="flex items-center justify-between pb-4 border-b">
              <div className="flex items-center gap-2 text-rose-600 font-bold">
                <AlertTriangle className="w-5 h-5" />
                <span>Confirm Action</span>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-2">
              <p className="text-sm text-gray-600">
                Are you sure you want to{" "}
                <strong className={selectedUser.status === "active" ? "text-rose-600" : "text-emerald-600"}>
                  {selectedUser.status === "active" ? "Ban" : "Unban"}
                </strong>{" "}
                user <span className="font-semibold text-gray-900">{selectedUser.full_name}</span>?
              </p>
              <p className="text-xs text-gray-400">
                {selectedUser.status === "active"
                  ? "This user will temporarily lose access to their account."
                  : "This user will regain access to their account."}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => void handleConfirmAction()}
                disabled={saving}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                  selectedUser.status === "active"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {saving
                  ? "Saving..."
                  : `Yes, ${selectedUser.status === "active" ? "Ban User" : "Unban User"}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
