'use client';

import React, { useState } from 'react';
import { Search, Ban, UserCheck, AlertTriangle, X } from 'lucide-react';

const initialUsers = [
  { id: '1', name: 'Sarah Johnson', email: 'sarah@acme.com', role: 'Owner', joined: 'Jan 5, 2026', meetings: 42, status: 'Active', avatar: 'SJ', color: 'bg-blue-600' },
  { id: '2', name: 'Mike Chen', email: 'mike@acme.com', role: 'Admin', joined: 'Jan 12, 2026', meetings: 28, status: 'Active', avatar: 'MC', color: 'bg-purple-600' },
  { id: '3', name: 'Alex Rivera', email: 'alex@acme.com', role: 'User', joined: 'Feb 1, 2026', meetings: 14, status: 'Banned', avatar: 'AR', color: 'bg-red-600' },
  { id: '4', name: 'Emily Davis', email: 'emily@acme.com', role: 'User', joined: 'Feb 15, 2026', meetings: 9, status: 'Active', avatar: 'ED', color: 'bg-emerald-600' },
  { id: '5', name: 'David Kim', email: 'david@acme.com', role: 'User', joined: 'Mar 3, 2026', meetings: 3, status: 'Active', avatar: 'DK', color: 'bg-amber-600' },
];

export default function UserManagementPage() {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Banned'>('All');
  const [selectedUser, setSelectedUser] = useState<(typeof initialUsers)[number] | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const filteredUsers = users.filter(
    (user) =>
      (statusFilter === 'All' || user.status === statusFilter) &&
      (user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleOpenBanModal = (user: (typeof initialUsers)[number]) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  const handleConfirmAction = () => {
    if (!selectedUser) return;
    setUsers((prevUsers) =>
      prevUsers.map((u) =>
        u.id === selectedUser.id
          ? { ...u, status: u.status === 'Active' ? 'Banned' : 'Active' }
          : u
      )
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

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by name or email..."
              className="pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 w-64 shadow-sm"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Banned')}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 shadow-sm"
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Banned">Banned</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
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
            {filteredUsers.length > 0 ? (
              filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="py-4 px-6 flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full ${user.color} text-white font-bold flex items-center justify-center text-sm shadow-sm`}>
                      {user.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-400">{user.email}</p>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        user.role === 'Owner'
                          ? 'bg-amber-50 text-amber-600 border-amber-200/60'
                          : user.role === 'Admin'
                          ? 'bg-blue-50 text-blue-600 border-blue-200/60'
                          : 'bg-gray-50 text-gray-600 border-gray-200'
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-gray-500">{user.joined}</td>
                  <td className="py-4 px-6 text-gray-500">{user.meetings}</td>
                  <td className="py-4 px-6">
                    {user.status === 'Active' ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200/60">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                        Banned
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-right">
                    {user.role !== 'Owner' && (
                      <button
                        onClick={() => handleOpenBanModal(user)}
                        className={`p-2 rounded-lg text-xs font-medium transition-colors ${
                          user.status === 'Active'
                            ? 'text-gray-400 hover:text-rose-600 hover:bg-rose-50'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                        title={user.status === 'Active' ? 'Ban User' : 'Unban User'}
                      >
                        {user.status === 'Active' ? <Ban className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="py-8 text-center text-gray-400 text-sm">
                  No users found matching “{searchTerm}”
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
                Are you sure you want to{' '}
                <strong className={selectedUser.status === 'Active' ? 'text-rose-600' : 'text-emerald-600'}>
                  {selectedUser.status === 'Active' ? 'Ban' : 'Unban'}
                </strong>{' '}
                user <span className="font-semibold text-gray-900">{selectedUser.name}</span>?
              </p>
              <p className="text-xs text-gray-400">
                {selectedUser.status === 'Active'
                  ? 'This user will temporarily lose access to their account.'
                  : 'This user will regain access to their account.'}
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
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-xl text-xs font-semibold text-white transition-colors ${
                  selectedUser.status === 'Active' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                Yes, {selectedUser.status === 'Active' ? 'Ban User' : 'Unban User'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
