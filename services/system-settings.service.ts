import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getPool } from "@/lib/db";

export type SystemSettings = {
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

export const DEFAULT_SYSTEM_SETTINGS: SystemSettings = {
  allowRegistration: true,
  maintenanceMode: false,
  sessionTimeoutHours: 24,
  require2FA: false,
  passwordMinLength: 8,
  maxLoginAttempts: 5,
  aiSummaryProcessing: true,
  speechToTextEngine: "gemini-3.6-flash",
  maxMeetingAudioMinutes: 120,
  emailNotifications: true,
  systemHealthAlerts: true,
};

let tableReady = false;

export async function ensureSystemSettingsTable() {
  if (tableReady) return;
  await getPool().execute(`
    CREATE TABLE IF NOT EXISTS system_settings (
      id TINYINT NOT NULL PRIMARY KEY,
      settings_json LONGTEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )
  `);
  tableReady = true;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === 1 || value === "1") return true;
  if (value === "false" || value === 0 || value === "0") return false;
  return fallback;
}

function asInt(value: unknown, fallback: number, allowed?: number[]): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n);
  if (allowed && !allowed.includes(rounded)) return fallback;
  return rounded;
}

export function mergeSystemSettings(raw: unknown): SystemSettings {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const engine = String(
    input.speechToTextEngine ?? DEFAULT_SYSTEM_SETTINGS.speechToTextEngine
  ).trim();
  return {
    allowRegistration: asBoolean(
      input.allowRegistration,
      DEFAULT_SYSTEM_SETTINGS.allowRegistration
    ),
    maintenanceMode: asBoolean(
      input.maintenanceMode,
      DEFAULT_SYSTEM_SETTINGS.maintenanceMode
    ),
    sessionTimeoutHours: asInt(input.sessionTimeoutHours, 24, [8, 24, 72]),
    require2FA: asBoolean(input.require2FA, DEFAULT_SYSTEM_SETTINGS.require2FA),
    passwordMinLength: asInt(input.passwordMinLength, 8, [6, 8, 12]),
    maxLoginAttempts: asInt(input.maxLoginAttempts, 5, [3, 5, 10]),
    aiSummaryProcessing: asBoolean(
      input.aiSummaryProcessing,
      DEFAULT_SYSTEM_SETTINGS.aiSummaryProcessing
    ),
    speechToTextEngine: engine || DEFAULT_SYSTEM_SETTINGS.speechToTextEngine,
    maxMeetingAudioMinutes: asInt(input.maxMeetingAudioMinutes, 120, [60, 120, 180]),
    emailNotifications: asBoolean(
      input.emailNotifications,
      DEFAULT_SYSTEM_SETTINGS.emailNotifications
    ),
    systemHealthAlerts: asBoolean(
      input.systemHealthAlerts,
      DEFAULT_SYSTEM_SETTINGS.systemHealthAlerts
    ),
  };
}

export async function getSystemSettings(): Promise<SystemSettings> {
  await ensureSystemSettingsTable();
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT settings_json FROM system_settings WHERE id = 1 LIMIT 1`
  );
  const raw = rows[0]?.settings_json;
  if (!raw) return { ...DEFAULT_SYSTEM_SETTINGS };
  try {
    return mergeSystemSettings(typeof raw === "string" ? JSON.parse(raw) : raw);
  } catch {
    return { ...DEFAULT_SYSTEM_SETTINGS };
  }
}

export async function saveSystemSettings(
  patch: Partial<SystemSettings>
): Promise<SystemSettings> {
  const next = mergeSystemSettings({
    ...(await getSystemSettings()),
    ...patch,
  });
  await getPool().execute<ResultSetHeader>(
    `INSERT INTO system_settings (id, settings_json)
     VALUES (1, ?)
     ON DUPLICATE KEY UPDATE settings_json = VALUES(settings_json)`,
    [JSON.stringify(next)]
  );
  return next;
}
