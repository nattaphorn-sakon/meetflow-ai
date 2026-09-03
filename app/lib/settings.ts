import type {
  LanguagePreference,
  ThemePreference,
  TimeFormatPreference,
  UserSettings,
} from "@/app/types";

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: "light",
  language: "en",
  timeFormat: "12h",
  notifications: {
    emailMeetings: true,
    emailSummary: true,
    desktopAlerts: false,
  },
  integrations: {
    googleCalendar: true,
    zoom: false,
    slack: true,
    notion: false,
  },
  twoFactor: true,
};

export function mergeUserSettings(
  settings?: Partial<UserSettings> | null
): UserSettings {
  return {
    ...DEFAULT_USER_SETTINGS,
    ...settings,
    notifications: {
      ...DEFAULT_USER_SETTINGS.notifications,
      ...settings?.notifications,
    },
    integrations: {
      ...DEFAULT_USER_SETTINGS.integrations,
      ...settings?.integrations,
    },
  };
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function readSettingsPayload(body: unknown): UserSettings | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  const notifications =
    raw.notifications && typeof raw.notifications === "object"
      ? (raw.notifications as Record<string, unknown>)
      : {};
  const integrations =
    raw.integrations && typeof raw.integrations === "object"
      ? (raw.integrations as Record<string, unknown>)
      : {};

  return mergeUserSettings({
    theme: raw.theme as ThemePreference,
    language: raw.language as LanguagePreference,
    timeFormat: raw.timeFormat as TimeFormatPreference,
    twoFactor: asBoolean(raw.twoFactor, DEFAULT_USER_SETTINGS.twoFactor),
    notifications: {
      emailMeetings: asBoolean(
        notifications.emailMeetings,
        DEFAULT_USER_SETTINGS.notifications.emailMeetings
      ),
      emailSummary: asBoolean(
        notifications.emailSummary,
        DEFAULT_USER_SETTINGS.notifications.emailSummary
      ),
      desktopAlerts: asBoolean(
        notifications.desktopAlerts,
        DEFAULT_USER_SETTINGS.notifications.desktopAlerts
      ),
    },
    integrations: {
      googleCalendar: asBoolean(
        integrations.googleCalendar,
        DEFAULT_USER_SETTINGS.integrations.googleCalendar
      ),
      zoom: asBoolean(integrations.zoom, DEFAULT_USER_SETTINGS.integrations.zoom),
      slack: asBoolean(
        integrations.slack,
        DEFAULT_USER_SETTINGS.integrations.slack
      ),
      notion: asBoolean(
        integrations.notion,
        DEFAULT_USER_SETTINGS.integrations.notion
      ),
    },
  });
}

export function validateSettings(settings: UserSettings): string | null {
  if (!["light", "dark", "system"].includes(settings.theme)) {
    return "Select a valid interface theme.";
  }
  if (!["en", "th"].includes(settings.language)) {
    return "Select a valid language.";
  }
  if (!["12h", "24h"].includes(settings.timeFormat)) {
    return "Select a valid time format.";
  }
  return null;
}
