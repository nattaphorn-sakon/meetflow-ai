'use client';

import React, { useEffect, useState } from 'react';
import { SlidersHorizontal, Shield, Bot, Bell } from 'lucide-react';
import { useToast } from '@/app/components/ui/Toast';
import { apiRequest } from '@/app/lib/api-client';

type AdminSettings = {
  allowRegistration: boolean;
  maintenanceMode: boolean;
  sessionTimeoutHours: number;
  require2FA: boolean;
  passwordMinLength: number;
  maxLoginAttempts: number;
  aiSummaryProcessing: boolean;
  speechToTextEngine: string;
  maxMeetingAudioMinutes: number;
  emailNotifications: boolean;
  systemHealthAlerts: boolean;
};

export default function AdminSettingsPage() {
  const [allowRegistration, setAllowRegistration] = useState(true);
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [sessionTimeout, setSessionTimeout] = useState('24');
  const [require2FA, setRequire2FA] = useState(false);
  const [passwordMinLength, setPasswordMinLength] = useState('8');
  const [maxLoginAttempts, setMaxLoginAttempts] = useState('5');
  const [aiSummaryProcessing, setAiSummaryProcessing] = useState(true);
  const [selectedAiModel, setSelectedAiModel] = useState('gemini-3.6-flash');
  const [maxMeetingAudioLength, setMaxMeetingAudioLength] = useState('120');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [systemAlerts, setSystemAlerts] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const result = await apiRequest<AdminSettings>('/api/admin/settings');
      if (cancelled) return;
      if (!result.ok || !result.data) {
        showToast(result.message || 'Unable to load settings', 'error');
        setLoading(false);
        return;
      }
      const settings = result.data;
      setAllowRegistration(settings.allowRegistration);
      setMaintenanceMode(settings.maintenanceMode);
      setSessionTimeout(String(settings.sessionTimeoutHours));
      setRequire2FA(settings.require2FA);
      setPasswordMinLength(String(settings.passwordMinLength));
      setMaxLoginAttempts(String(settings.maxLoginAttempts));
      setAiSummaryProcessing(settings.aiSummaryProcessing);
      setSelectedAiModel(settings.speechToTextEngine);
      setMaxMeetingAudioLength(String(settings.maxMeetingAudioMinutes));
      setEmailNotifications(settings.emailNotifications);
      setSystemAlerts(settings.systemHealthAlerts);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const handleSaveChanges = async () => {
    setSaving(true);
    const result = await apiRequest<AdminSettings>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        allowRegistration,
        maintenanceMode,
        sessionTimeoutHours: Number(sessionTimeout),
        require2FA,
        passwordMinLength: Number(passwordMinLength),
        maxLoginAttempts: Number(maxLoginAttempts),
        aiSummaryProcessing,
        speechToTextEngine: selectedAiModel,
        maxMeetingAudioMinutes: Number(maxMeetingAudioLength),
        emailNotifications,
        systemHealthAlerts: systemAlerts,
      }),
    });
    setSaving(false);
    if (!result.ok) {
      showToast(result.message || 'Unable to save settings', 'error');
      return;
    }
    showToast('Settings updated successfully!');
  };

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Admin Settings</h1>
        <p className="text-sm text-gray-500 mt-1">
          Configure global system parameters, security policies, AI integration, and notifications
        </p>
      </div>

      {/* 1. General System Controls */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <SlidersHorizontal className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">General System Controls</h2>
            <p className="text-xs text-gray-500">Manage public access and application maintenance state</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="allow-reg" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Allow New User Registrations
              </label>
              <p className="text-xs text-gray-500">Permit new users to sign up to MeetFlow</p>
            </div>
            <input
              id="allow-reg"
              type="checkbox"
              checked={allowRegistration}
              onChange={(e) => setAllowRegistration(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="maint-mode" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Maintenance Mode
              </label>
              <p className="text-xs text-gray-500">Lock the application for general users during system updates</p>
            </div>
            <input
              id="maint-mode"
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="session-timeout" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Session Expiration (Hours)
              </label>
              <p className="text-xs text-gray-500">Automatically logout inactive JWT session tokens</p>
            </div>
            <select
              id="session-timeout"
              value={sessionTimeout}
              onChange={(e) => setSessionTimeout(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="8">8 Hours</option>
              <option value="24">24 Hours (1 Day)</option>
              <option value="72">72 Hours (3 Days)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Security & Authentication Policies */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <Shield className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">Security & Authentication</h2>
            <p className="text-xs text-gray-500">Password strength policies and access restriction settings</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="req-2fa" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Enforce Two-Factor Authentication (2FA)
              </label>
              <p className="text-xs text-gray-500">Require all Admin and Project Owner accounts to enable 2FA</p>
            </div>
            <input
              id="req-2fa"
              type="checkbox"
              checked={require2FA}
              onChange={(e) => setRequire2FA(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="pass-length" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Minimum Password Length
              </label>
              <p className="text-xs text-gray-500">Set minimum length for new user passwords during registration</p>
            </div>
            <select
              id="pass-length"
              value={passwordMinLength}
              onChange={(e) => setPasswordMinLength(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="6">6 Characters</option>
              <option value="8">8 Characters (Recommended)</option>
              <option value="12">12 Characters</option>
            </select>
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="max-attempts" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Max Login Attempts
              </label>
              <p className="text-xs text-gray-500">Temporary lock accounts after consecutive failed logins</p>
            </div>
            <select
              id="max-attempts"
              value={maxLoginAttempts}
              onChange={(e) => setMaxLoginAttempts(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="3">3 Attempts</option>
              <option value="5">5 Attempts</option>
              <option value="10">10 Attempts</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. AI & Speech Processing Config */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <Bot className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">AI & Speech-to-Text Services</h2>
            <p className="text-xs text-gray-500">Configure AI summary processing and speech recognition models</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="ai-proc" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Enable AI Summary Processing
              </label>
              <p className="text-xs text-gray-500">Enable automatic background meeting transcription and summary</p>
            </div>
            <input
              id="ai-proc"
              type="checkbox"
              checked={aiSummaryProcessing}
              onChange={(e) => setAiSummaryProcessing(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="ai-model" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Speech-to-Text Engine
              </label>
              <p className="text-xs text-gray-500">Select AI model used for converting meeting audio to text</p>
            </div>
            <select
              id="ai-model"
              value={selectedAiModel}
              onChange={(e) => setSelectedAiModel(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="gemini-3.6-flash">Gemini 3.6 Flash</option>
              <option value="whisper-v3-turbo">Whisper v3 Turbo (Fast)</option>
              <option value="whisper-large">Whisper Large (High Accuracy)</option>
              <option value="gemini-audio">Gemini Audio Engine</option>
            </select>
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="max-audio" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Max Meeting Recording Limit (Minutes)
              </label>
              <p className="text-xs text-gray-500">Maximum allowed audio recording duration per meeting</p>
            </div>
            <select
              id="max-audio"
              value={maxMeetingAudioLength}
              onChange={(e) => setMaxMeetingAudioLength(e.target.value)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="60">60 Minutes</option>
              <option value="120">120 Minutes (2 Hours)</option>
              <option value="180">180 Minutes (3 Hours)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 4. Notifications & System Alerts */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <Bell className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-gray-900">Notifications & Alerts</h2>
            <p className="text-xs text-gray-500">Configure global email notifications and automated alerts</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="email-notif" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Global Email Notifications
              </label>
              <p className="text-xs text-gray-500">Send email invitations and meeting summary reports</p>
            </div>
            <input
              id="email-notif"
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pb-4 border-b border-gray-100">
            <div className="space-y-0.5">
              <label htmlFor="system-alerts" className="text-sm font-semibold text-gray-900 cursor-pointer">
                Admin System Health Alerts
              </label>
              <p className="text-xs text-gray-500">Notify admin when AI engine or database service experiences downtime</p>
            </div>
            <input
              id="system-alerts"
              type="checkbox"
              checked={systemAlerts}
              onChange={(e) => setSystemAlerts(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Save Button Bar */}
      <div className="flex justify-end pt-4">
        <button
          onClick={() => void handleSaveChanges()}
          disabled={loading || saving}
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-xl transition-all shadow-sm disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Save All Changes'}
        </button>
      </div>
    </div>
  );
}
