"use client";
import { Plus, MoreHorizontal } from "lucide-react";
import RoleBadge from "./RoleBadge";
import StatusBadge from "./StatusBadge";
const members = [
  {
    name: "Sarah Johnson",
    email: "sarah@acme.com",
    role: "Owner",
    status: "Active",
  },
  {
    name: "Michael Chen",
    email: "michael@acme.com",
    role: "Admin",
    status: "Active",
  },
  {
    name: "Emily Davis",
    email: "emily@acme.com",
    role: "Member",
    status: "Pending",
  },
  {
    name: "Alex Wilson",
    email: "alex@acme.com",
    role: "Member",
    status: "Active",
  },
];
export default function MembersTable() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white shadow-sm">

      <div className="flex items-center justify-between border-b border-gray-100 p-6">

        <div>
          <h2 className="text-xl font-semibold text-gray-900">
            Acme Corp Members
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Manage workspace members and permissions
          </p>
        </div>

        <button
  className="flex h-11 items-center rounded-full bg-blue-600 px-5 text-sm font-medium text-white transition hover:bg-blue-700"
>
  <Plus className="mr-2 h-4 w-4" />
  Invite Member
</button>

      </div>

      <table className="w-full">

        <thead>

          <tr className="border-b border-gray-100 text-left text-sm text-gray-500">

            <th className="px-6 py-4 font-medium">Member</th>
            <th className="font-medium">Role</th>
            <th className="font-medium">Status</th>
            <th className="w-16"></th>

          </tr>

        </thead>

        <tbody>

          {members.map((member) => (
            <tr
              key={member.email}
              className="group border-b border-gray-100 transition hover:bg-slate-50"
            >
              <td className="px-6 py-5">

                <div className="flex items-center gap-4">

                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-700">
                    {member.name.charAt(0)}
                  </div>

                  <div>

                    <p className="font-medium text-gray-900">
                      {member.name}
                    </p>

                    <p className="text-sm text-gray-500">
                      {member.email}
                    </p>

                  </div>

                </div>

              </td>

              <td>
                <RoleBadge role={member.role} />
              </td>

              <td>
                <StatusBadge status={member.status} />
              </td>

              <td>

                <button className="rounded-lg p-2 opacity-0 transition group-hover:opacity-100 hover:bg-gray-100">

                  <MoreHorizontal size={18} />

                </button>

              </td>

            </tr>
          ))}

        </tbody>

      </table>

    </div>
  );
}