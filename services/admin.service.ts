import type { ResultSetHeader, RowDataPacket } from "mysql2";

import { getUsersPresence } from "@/lib/app-presence";
import { findUserById } from "@/lib/auth-server";
import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import { asNumber, asString, getColumns } from "@/lib/schema";

export type AdminUserRow = {
  user_id: number;
  full_name: string;
  email: string;
  profile_image: string | null;
  role: string;
  display_role: "Admin" | "Owner" | "User";
  status: "active" | "inactive";
  online: boolean;
  created_at: string;
  meetings: number;
};

export type AdminOverview = {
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
  users: AdminUserRow[];
  userCount: number;
  operational: boolean;
};

function monthRange(timeZone = "Asia/Bangkok") {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const [year, month] = today.split("-").map(Number);
  const thisStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextStart = `${nextYear}-${String(nextMonth).padStart(2, "0")}-01`;
  const lastMonth = month === 1 ? 12 : month - 1;
  const lastYear = month === 1 ? year - 1 : year;
  const lastStart = `${lastYear}-${String(lastMonth).padStart(2, "0")}-01`;
  return { thisStart, nextStart, lastStart };
}

function monthChangeLabel(current: number, previous: number): string {
  if (previous === 0 && current === 0) return "No change this month";
  if (previous === 0) return "New this month";
  const pct = Math.round(((current - previous) / previous) * 100);
  if (pct === 0) return "No change this month";
  return `${pct > 0 ? "+" : ""}${pct}% this month`;
}

function formatMinutes(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "0m";
  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours <= 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

async function meetingCountsByUser(): Promise<Map<number, number>> {
  const map = new Map<number, number>();
  try {
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT user_id, COUNT(DISTINCT meeting_id) AS meetings
       FROM (
         SELECT user_id, meeting_id FROM meeting_participants
         UNION
         SELECT created_by AS user_id, meeting_id FROM meetings
       ) t
       GROUP BY user_id`
    );
    for (const row of rows) {
      map.set(asNumber(row.user_id), asNumber(row.meetings));
    }
  } catch {
    // tables may be missing on older schemas
  }
  return map;
}

async function workspaceOwnerIds(): Promise<Set<number>> {
  const owners = new Set<number>();
  try {
    const cols = await getColumns("workspaces");
    if (!cols.has("owner_id")) return owners;
    const [rows] = await getPool().query<RowDataPacket[]>(
      `SELECT DISTINCT owner_id FROM workspaces`
    );
    for (const row of rows) owners.add(asNumber(row.owner_id));
  } catch {
    // ignore
  }
  return owners;
}

function mapDisplayRole(
  role: string,
  userId: number,
  owners: Set<number>
): AdminUserRow["display_role"] {
  if (role.trim().toLowerCase() === "admin") return "Admin";
  if (owners.has(userId)) return "Owner";
  return "User";
}

export async function listAdminUsers(): Promise<AdminUserRow[]> {
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT user_id, full_name, email, profile_image, role, status, created_at
     FROM users
     ORDER BY created_at DESC, user_id DESC`
  );
  const userIds = rows.map((row) => asNumber(row.user_id));
  const [meetings, owners, presence] = await Promise.all([
    meetingCountsByUser(),
    workspaceOwnerIds(),
    getUsersPresence(userIds),
  ]);
  return rows.map((row) => {
    const userId = asNumber(row.user_id);
    const status = asString(row.status, "active").toLowerCase();
    return {
      user_id: userId,
      full_name: asString(row.full_name),
      email: asString(row.email),
      profile_image: row.profile_image ? asString(row.profile_image) : null,
      role: asString(row.role, "user"),
      display_role: mapDisplayRole(asString(row.role, "user"), userId, owners),
      status: status === "inactive" ? "inactive" : "active",
      online: presence.get(userId)?.online ?? false,
      created_at: asString(row.created_at),
      meetings: meetings.get(userId) ?? 0,
    };
  });
}

async function periodCounts(
  table: string,
  column: string,
  lastStart: string,
  thisStart: string,
  nextStart: string,
  extraWhere = ""
): Promise<{ total: number; thisMonth: number; lastMonth: number }> {
  try {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN ${column} >= ? AND ${column} < ? THEN 1 ELSE 0 END) AS this_month,
         SUM(CASE WHEN ${column} >= ? AND ${column} < ? THEN 1 ELSE 0 END) AS last_month
       FROM \`${table}\`
       ${extraWhere}`,
      [thisStart, nextStart, lastStart, thisStart]
    );
    return {
      total: asNumber(rows[0]?.total),
      thisMonth: asNumber(rows[0]?.this_month),
      lastMonth: asNumber(rows[0]?.last_month),
    };
  } catch {
    return { total: 0, thisMonth: 0, lastMonth: 0 };
  }
}

async function averageMeetingMinutes(start: string, end: string): Promise<number> {
  try {
    const [rows] = await getPool().execute<RowDataPacket[]>(
      `SELECT AVG(duration_minutes) AS avg_minutes
       FROM (
         SELECT
           CASE
             WHEN live_started_at IS NOT NULL AND live_ended_at IS NOT NULL
               THEN TIMESTAMPDIFF(MINUTE, live_started_at, live_ended_at)
             WHEN start_time IS NOT NULL AND end_time IS NOT NULL
               THEN TIME_TO_SEC(TIMEDIFF(end_time, start_time)) / 60
             ELSE NULL
           END AS duration_minutes
         FROM meetings
         WHERE COALESCE(meeting_date, DATE(created_at)) >= ?
           AND COALESCE(meeting_date, DATE(created_at)) < ?
       ) durations
       WHERE duration_minutes IS NOT NULL
         AND duration_minutes > 0
         AND duration_minutes < 1440`,
      [start, end]
    );
    return asNumber(rows[0]?.avg_minutes);
  } catch {
    return 0;
  }
}

export async function getAdminOverview(): Promise<AdminOverview> {
  const { thisStart, nextStart, lastStart } = monthRange();
  const [users, userStats, meetingStats, summaryStats, avgThis, avgLast] =
    await Promise.all([
      listAdminUsers(),
      periodCounts("users", "created_at", lastStart, thisStart, nextStart),
      periodCounts(
        "meetings",
        "COALESCE(meeting_date, DATE(created_at))",
        lastStart,
        thisStart,
        nextStart
      ),
      periodCounts(
        "meeting_summaries",
        "generated_at",
        lastStart,
        thisStart,
        nextStart,
        `WHERE (
           (summary IS NOT NULL AND TRIM(summary) <> '')
           OR (summary_text IS NOT NULL AND TRIM(summary_text) <> '')
         )`
      ),
      averageMeetingMinutes(thisStart, nextStart),
      averageMeetingMinutes(lastStart, thisStart),
    ]);

  return {
    stats: {
      totalUsers: userStats.total,
      usersSubtitle: monthChangeLabel(userStats.thisMonth, userStats.lastMonth),
      meetingsThisMonth: meetingStats.thisMonth,
      meetingsSubtitle: monthChangeLabel(
        meetingStats.thisMonth,
        meetingStats.lastMonth
      ),
      aiSummaries: summaryStats.total,
      summariesSubtitle: monthChangeLabel(
        summaryStats.thisMonth,
        summaryStats.lastMonth
      ),
      avgMeetingLength: formatMinutes(avgThis),
      avgSubtitle:
        avgThis <= 0 && avgLast <= 0
          ? "No meetings this month"
          : monthChangeLabel(avgThis, avgLast),
    },
    users: users.slice(0, 5),
    userCount: users.length,
    operational: true,
  };
}

export async function pingAdminHealth(): Promise<{
  operational: boolean;
  aiConfigured: boolean;
}> {
  await getPool().query("SELECT 1");
  return {
    operational: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  };
}

export async function setAdminUserStatus(
  actorId: number,
  userId: number,
  status: "active" | "inactive"
): Promise<AdminUserRow> {
  if (actorId === userId) {
    throw new HttpError(400, "You cannot change your own account status");
  }
  const target = await findUserById(userId);
  if (!target) throw new HttpError(404, "User not found");
  if (target.role.trim().toLowerCase() === "admin") {
    throw new HttpError(403, "Admin accounts cannot be banned");
  }
  await getPool().execute<ResultSetHeader>(
    `UPDATE users SET status = ? WHERE user_id = ?`,
    [status, userId]
  );
  const users = await listAdminUsers();
  const updated = users.find((user) => user.user_id === userId);
  if (!updated) throw new HttpError(404, "User not found");
  return updated;
}
