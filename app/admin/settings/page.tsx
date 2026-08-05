// app/admin/settings/page.tsx
import React from 'react';
import { Sliders, ShieldAlert, Bell, Database } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Admin Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Configure global system parameters and security policies</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm max-w-3xl space-y-6">
        <div>
          <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
            <Sliders className="w-4 h-4 text-blue-600" />
            General System Controls
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">Manage public access and maintenance state</p>
        </div>

        <div className="space-y-4 border-t pt-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-800">Allow New User Registrations</p>
              <p className="text-xs text-gray-400">Permit new users to sign up to MeetFlow</p>
            </div>
            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 rounded cursor-pointer" />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <p className="text-sm font-medium text-gray-800">Maintenance Mode</p>
              <p className="text-xs text-gray-400">Lock the application for general users during updates</p>
            </div>
            <input type="checkbox" className="w-4 h-4 text-blue-600 rounded cursor-pointer" />
          </div>

          <div className="flex items-center justify-between border-t pt-4">
            <div>
              <p className="text-sm font-medium text-gray-800">AI Summary Processing</p>
              <p className="text-xs text-gray-400">Enable automatic background summary generation</p>
            </div>
            <input type="checkbox" defaultChecked className="w-4 h-4 text-blue-600 rounded cursor-pointer" />
          </div>
        </div>

        <div className="pt-4 border-t flex justify-end">
          <button className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs rounded-xl shadow-sm transition-colors">
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
