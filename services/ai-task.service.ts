import { ApiError, GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";
import type { RowDataPacket } from "mysql2";

import { getPool, withTransaction } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asNullableString,
  asSqlDate,
  asString,
  ensureMeetingActionItemsTable,
  insertRow,
} from "@/lib/schema";
import {
  assertMeetingParticipantOrOrganizer,
  getMeetingRow,
} from "@/services/meeting.service";
import { getProjectRow, listProjectMembers } from "@/services/project.service";
import { getTaskForUser } from "@/services/task.service";
import { listMeetingTranscripts } from "@/services/transcription.service";
import { listWorkspaceMembers } from "@/services/workspace.service";

export type MeetingActionItem = {
  id: number;
  meeting_id: number;
  title: string;
  description: string | null;
  assignee_name: string | null;
  assignee_user_id: number | null;
  due_date: string | null;
  converted_task_id: number | null;
  session_date: string | null;
  created_at: string | null;
  updated_at: string | null;
};

type CandidateMember = {
  user_id: number;
  full_name: string;
  email: string;
};

const generating = new Set<number>();
const CHUNK_INPUT_TOKENS = 60_000;
const LLM_TIMEOUT_MS = 120_000;
const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";
const MAX_ACTION_ITEMS = 20;

const geminiItemSchema = z.object({
  title: z.string().trim().min(1),
  description: z.string().trim().nullable().optional(),
  assigneeName: z.string().trim().nullable().optional(),
  dueDate: z.string().trim().nullable().optional(),
});

const geminiResultSchema = z.object({
  actionItems: z.array(geminiItemSchema).optional().default([]),
});

const SYSTEM_PROMPT = `You are an AI meeting action-item extractor.

Read the complete meeting transcript and identify genuine unfinished work,
required follow-up, and clear next steps.

Create an Action Item when the transcript indicates that something:
- is not finished yet
- still needs to happen
- must be done later
- is a next step
- is remaining work
- was assigned, requested, or implied as upcoming work

Do NOT require an assignee.
Do NOT require a deadline.
Do NOT require an explicit command such as "ช่วย", "ทำ", or "ไปทำให้".

Examples that SHOULD become Action Items:
- "หน้า Reports ยังไม่เสร็จ เดี๋ยวต้องทำต่อ" → "ทำหน้า Reports ให้เสร็จ"
- "Meeting ต้องทดสอบอีกรอบ" → "ทดสอบระบบ Meeting อีกครั้ง"
- "เดี๋ยวต้องส่งสรุปให้อาจารย์" → "ส่งสรุปการประชุมให้อาจารย์"
- "พลอยช่วยแก้ Dashboard พรุ่งนี้นะ" → "แก้ไข Dashboard" with assigneeName and dueDate when stated

Examples that must NOT become Action Items:
- "เมื่อกี้เราทดสอบ Transcript แล้ว"
- "เราได้ทดลองพูดเพื่อตรวจสอบระบบแล้ว"
- greetings, filler, casual conversation
- descriptions of work that already happened
- completed activities

Do not create tasks from greetings, filler words, STT noise,
or irrelevant discussion.

Do not invent work that was never implied.

Combine repeated mentions of the same unfinished work into one item.

Return a concise task title written as future work.
Every title must contain a concrete action and object or deliverable.
Avoid vague titles such as "ทำสรุปให้เสร็จ"; use the surrounding context
to write a specific title such as "สรุปผลการทดสอบ Meeting".

Do not turn a question, status update, idea, or completed test into a task
unless the surrounding conversation contains a clear commitment or next step.

Each transcript line may start with its actual spoken date in [YYYY-MM-DD].
Resolve relative deadlines such as "พรุ่งนี้" from that line's date, not
from the scheduled meeting date. Use the meeting date only as a fallback.

Speech-to-text may slightly misspell a participant's name. Resolve it to a
known participant only when the transcript clearly refers to that person.

Assignee and dueDate are optional.
Extract an assignee only when clearly supported by the transcript.
Extract a deadline only when clearly supported by the transcript.
Never invent an assignee, deadline, fact, or task.

If assignee is unknown, assigneeName must be null.
If deadline is unknown, dueDate must be null.
dueDate must be YYYY-MM-DD or null.

Return JSON only with this shape:
{ "actionItems": [{ "title": "string", "description": "string or null", "assigneeName": "string or null", "dueDate": "YYYY-MM-DD or null" }] }`;

function estimateTokens(text: string) {
  const thai = (text.match(/[\u0E00-\u0E7F]/g) || []).length;
  const other = Math.max(0, text.length - thai);
  return Math.max(1, Math.ceil(thai / 1.8 + other / 4));
}

function normalizeLine(text: string) {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function isFillerLine(text: string) {
  return /^(ฮัลโหล|สวัสดีค่ะ|สวัสดีครับ|สวัสดี|hello|hi|hey|ok+|okay|โอเคค่ะ|โอเคครับ|โอเค|อืม+|อ่า+|เอ่อ+|umm+|uh+|เค)$/i.test(
    text.replace(/[.!?…,]+$/g, "").trim()
  );
}

function similarText(left: string, right: string) {
  const a = normalizeLine(left);
  const b = normalizeLine(right);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) {
    return Math.min(a.length, b.length) / Math.max(a.length, b.length) >= 0.72;
  }
  return false;
}

function cleanTranscriptForAi(
  rows: { speaker_name: string; text: string; created_at?: string | null }[]
) {
  const cleaned: { speaker: string; text: string; spokenDate: string | null }[] = [];
  for (const row of rows) {
    const text = row.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (isFillerLine(text)) continue;
    const speaker = row.speaker_name.trim() || "Participant";
    const spokenDate = asSqlDate(row.created_at);
    const previous = cleaned[cleaned.length - 1];
    if (previous && similarText(previous.text, text)) continue;
    if (
      previous &&
      previous.speaker === speaker &&
      previous.spokenDate === spokenDate
    ) {
      previous.text = `${previous.text} ${text}`.replace(/\s+/g, " ").trim();
      continue;
    }
    cleaned.push({ speaker, text, spokenDate });
  }
  return cleaned
    .map((row) =>
      `${row.spokenDate ? `[${row.spokenDate}] ` : ""}${row.speaker}: ${row.text}`
    )
    .join("\n");
}

function chunkTranscript(transcript: string, maxTokens: number) {
  const lines = transcript.split("\n").filter((line) => line.trim());
  if (!lines.length) return [];
  if (estimateTokens(transcript) <= maxTokens) return [transcript];
  const chunks: string[] = [];
  let current: string[] = [];
  let tokens = 0;
  for (const line of lines) {
    const lineTokens = estimateTokens(line);
    if (current.length && tokens + lineTokens > maxTokens) {
      chunks.push(current.join("\n"));
      current = [line];
      tokens = lineTokens;
      continue;
    }
    current.push(line);
    tokens += lineTokens;
  }
  if (current.length) chunks.push(current.join("\n"));
  return chunks;
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = (fenced?.[1] ?? trimmed).trim();
  try {
    return JSON.parse(raw);
  } catch {
    return { actionItems: [] };
  }
}

function geminiConfig() {
  const provider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (provider !== "gemini") {
    throw new HttpError(
      503,
      "AI tasks need Gemini. Set AI_PROVIDER=gemini in .env.local."
    );
  }
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      503,
      "AI tasks need a Gemini API key. Add GEMINI_API_KEY in .env.local."
    );
  }
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  return { apiKey, model };
}

let geminiClient: GoogleGenAI | null = null;
let geminiClientKey: string | null = null;

function getGeminiClient(apiKey: string) {
  if (!geminiClient || geminiClientKey !== apiKey) {
    geminiClient = new GoogleGenAI({ apiKey });
    geminiClientKey = apiKey;
  }
  return geminiClient;
}

function throwGeminiError(error: unknown): never {
  const name = error instanceof Error ? error.name : "";
  if (name === "TimeoutError" || name === "AbortError") {
    throw new HttpError(504, "Gemini timed out while generating action items.");
  }
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 401 || status === 403) {
    throw new HttpError(
      503,
      "Gemini rejected the request. Check GEMINI_API_KEY in .env.local."
    );
  }
  if (status === 404) {
    throw new HttpError(
      503,
      "The configured Gemini model is unavailable. Check GEMINI_MODEL."
    );
  }
  if (status === 429) {
    throw new HttpError(
      503,
      "Gemini is rate limited. Try generating action items again shortly."
    );
  }
  throw new HttpError(503, "Gemini could not generate action items.");
}

function parseActionItems(content: string) {
  const parsed = geminiResultSchema.safeParse(extractJson(content));
  if (!parsed.success) {
    throw new HttpError(502, "Gemini returned invalid action items.");
  }
  return parsed.data.actionItems;
}

async function requestActionItems(userPrompt: string, jsonMode: boolean) {
  const { apiKey, model } = geminiConfig();
  const ai = getGeminiClient(apiKey);
  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction: SYSTEM_PROMPT,
      temperature: 0.2,
      maxOutputTokens: 4096,
      abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      ...(jsonMode
        ? {
            responseMimeType: "application/json" as const,
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                actionItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      description: { type: Type.STRING },
                      assigneeName: { type: Type.STRING },
                      dueDate: { type: Type.STRING },
                    },
                    required: ["title"],
                  },
                },
              },
              required: ["actionItems"],
            },
          }
        : {}),
    },
  });
  const content = response.text?.trim();
  if (!content) {
    throw new HttpError(502, "Gemini returned empty action items.");
  }
  return parseActionItems(content);
}

async function extractActionItems(userPrompt: string) {
  try {
    return await requestActionItems(userPrompt, true);
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof ApiError && error.status === 400) {
      try {
        return await requestActionItems(userPrompt, false);
      } catch (retryError) {
        if (retryError instanceof HttpError) throw retryError;
        return throwGeminiError(retryError);
      }
    }
    return throwGeminiError(error);
  }
}

function meetingDateStamp(row: RowDataPacket) {
  const raw = asString(row.meeting_date || row.date || row.start_date);
  return asSqlDate(raw);
}

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/[().,]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function matchAssignee(
  name: string | null | undefined,
  members: CandidateMember[]
): number | null {
  const wanted = normalizeName(name || "");
  if (!wanted) return null;
  const scored = members.filter((member) => {
    const full = normalizeName(member.full_name);
    const email = normalizeName(member.email.split("@")[0] || "");
    const parts = full.split(" ").filter(Boolean);
    return (
      full === wanted ||
      email === wanted ||
      parts.includes(wanted) ||
      parts[0] === wanted ||
      (wanted.length >= 3 && (full.includes(wanted) || wanted.includes(full)))
    );
  });
  const unique = [...new Map(scored.map((member) => [member.user_id, member])).values()];
  return unique.length === 1 ? unique[0].user_id : null;
}

function dedupeItems(
  items: z.infer<typeof geminiItemSchema>[]
): z.infer<typeof geminiItemSchema>[] {
  const kept: z.infer<typeof geminiItemSchema>[] = [];
  for (const item of items) {
    const title = item.title.replace(/\s+/g, " ").trim();
    if (!title || isFillerLine(title)) continue;
    const previous = kept.find((row) => similarText(row.title, title));
    if (previous) {
      if (!previous.description && item.description) {
        previous.description = item.description;
      }
      if (!previous.assigneeName && item.assigneeName) {
        previous.assigneeName = item.assigneeName;
      }
      if (!previous.dueDate && item.dueDate) {
        previous.dueDate = item.dueDate;
      }
      continue;
    }
    kept.push({
      title,
      description: item.description?.trim() || null,
      assigneeName: item.assigneeName?.trim() || null,
      dueDate: asSqlDate(item.dueDate),
    });
    if (kept.length >= MAX_ACTION_ITEMS) break;
  }
  return kept;
}

function mapItem(row: RowDataPacket): MeetingActionItem {
  return {
    id: asNumber(row.id),
    meeting_id: asNumber(row.meeting_id),
    title: asString(row.title),
    description: asNullableString(row.description),
    assignee_name: asNullableString(row.suggested_assignee_name),
    assignee_user_id: row.suggested_assignee_user_id
      ? asNumber(row.suggested_assignee_user_id)
      : null,
    due_date: asSqlDate(row.suggested_due_date),
    converted_task_id: row.converted_task_id
      ? asNumber(row.converted_task_id)
      : null,
    session_date: asSqlDate(row.session_date),
    created_at: row.created_at ? asString(row.created_at) : null,
    updated_at: row.updated_at ? asString(row.updated_at) : null,
  };
}

async function assigneeCandidates(
  userId: number,
  projectId: number
): Promise<CandidateMember[]> {
  const projectMembers = await listProjectMembers(projectId);
  if (projectMembers.length > 0) {
    return projectMembers.map((member) => ({
      user_id: member.user_id,
      full_name: member.full_name,
      email: member.email,
    }));
  }
  const project = await getProjectRow(projectId);
  const workspaceId = asNumber(project.workspace_id);
  if (!workspaceId) return [];
  const members = await listWorkspaceMembers(workspaceId, userId);
  return members.map((member) => ({
    user_id: member.user_id,
    full_name: member.full_name,
    email: member.email,
  }));
}

export async function listMeetingActionItems(
  meetingId: number,
  userId: number,
  sessionDate?: string
) {
  await ensureMeetingActionItemsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const dateFilter = /^\d{4}-\d{2}-\d{2}$/.test(sessionDate ?? "")
    ? sessionDate
    : null;
  const dateClause = dateFilter ? "AND session_date = ?" : "";
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT id, meeting_id, title, description, suggested_assignee_name,
            suggested_assignee_user_id, suggested_due_date, converted_task_id,
            session_date, created_at, updated_at
     FROM meeting_action_items
     WHERE meeting_id = ?
       ${dateClause}
     ORDER BY id ASC`,
    dateFilter ? [meetingId, dateFilter] : [meetingId]
  );
  return rows.map(mapItem);
}

export async function createMeetingActionItem(
  meetingId: number,
  userId: number,
  text: string
) {
  await ensureMeetingActionItemsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const id = await insertRow("meeting_action_items", {
    meeting_id: meetingId,
    title: text.trim(),
  });
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_action_items WHERE id = ? AND meeting_id = ? LIMIT 1`,
    [id, meetingId]
  );
  if (!rows[0]) throw new HttpError(500, "Unable to create action item.");
  return mapItem(rows[0]);
}

export async function generateMeetingActionItems(
  meetingId: number,
  userId: number,
  sessionDate?: string
) {
  const { getSystemSettings } = await import("@/services/system-settings.service");
  const settings = await getSystemSettings();
  if (!settings.aiSummaryProcessing) {
    throw new HttpError(403, "AI summary processing is disabled.");
  }
  await ensureMeetingActionItemsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const dateFilter = /^\d{4}-\d{2}-\d{2}$/.test(sessionDate ?? "")
    ? sessionDate
    : null;
  console.log("[AI] Provider:", process.env.AI_PROVIDER);
  console.log(
    "[AI] Gemini key configured:",
    Boolean(process.env.GEMINI_API_KEY)
  );
  if (generating.has(meetingId)) {
    throw new HttpError(409, "Action items are already being generated.");
  }
  generating.add(meetingId);
  try {
    const existing = await listMeetingActionItems(
      meetingId,
      userId,
      dateFilter ?? undefined
    );
    const converted = existing.filter((item) => item.converted_task_id);
    const transcripts = [...(await listMeetingTranscripts(
      meetingId,
      userId,
      dateFilter ?? undefined
    ))].sort(
      (left, right) => {
        const time =
          new Date(left.created_at || left.started_at || 0).getTime() -
          new Date(right.created_at || right.started_at || 0).getTime();
        return time || left.id - right.id;
      }
    );
    const source = cleanTranscriptForAi(transcripts);
    if (!source) {
      throw new HttpError(400, "No transcript is available for this meeting yet.");
    }

    const meeting = await getMeetingRow(meetingId);
    const projectId = asNumber(meeting.project_id);
    const members = await assigneeCandidates(userId, projectId);
    const meetingDate = meetingDateStamp(meeting);
    const knownPeople = members
      .map((member) => member.full_name)
      .filter(Boolean)
      .join(", ");
    const context = [
      meetingDate ? `Meeting date: ${meetingDate}` : null,
      knownPeople ? `Known participants: ${knownPeople}` : null,
      "Include unfinished work and next steps even when no assignee or deadline is named.",
      "Resolve relative deadlines from the [YYYY-MM-DD] date on each transcript line. Use the meeting date only when a line has no date.",
      "If an assignee is unclear, assigneeName must be null.",
      "If a deadline is unclear, dueDate must be null.",
    ]
      .filter(Boolean)
      .join("\n");

    const chunks = chunkTranscript(source, CHUNK_INPUT_TOKENS);
    const collected: z.infer<typeof geminiItemSchema>[] = [];
    if (chunks.length <= 1) {
      collected.push(
        ...(await extractActionItems(
          `${context}\n\nMeeting transcript:\n\n${source}`
        ))
      );
    } else {
      for (let index = 0; index < chunks.length; index += 1) {
        collected.push(
          ...(await extractActionItems(
            `${context}\n\nThis is part ${index + 1} of ${chunks.length} of one meeting. Extract action items from this part only. Do not mention part numbers.\n\n${chunks[index]}`
          ))
        );
      }
      const merged = await extractActionItems(
        `${context}\n\nMerge these action-item lists from one meeting. Combine duplicates. Return one final list.\n\n${JSON.stringify({ actionItems: collected })}`
      );
      collected.length = 0;
      collected.push(...merged);
    }

    const items = dedupeItems(collected).filter(
      (item) =>
        !converted.some((saved) => similarText(saved.title, item.title))
    );
    await withTransaction(async (conn) => {
      const deleteDateClause = dateFilter ? "AND session_date = ?" : "";
      await conn.execute(
        `DELETE FROM meeting_action_items
         WHERE meeting_id = ?
           AND converted_task_id IS NULL
           ${deleteDateClause}`,
        dateFilter ? [meetingId, dateFilter] : [meetingId]
      );
      for (const item of items) {
        const assigneeName = item.assigneeName?.trim() || null;
        await insertRow(
          "meeting_action_items",
          {
            meeting_id: meetingId,
            title: item.title,
            description: item.description?.trim() || null,
            suggested_assignee_name: assigneeName,
            suggested_assignee_user_id: matchAssignee(assigneeName, members),
            suggested_due_date: asSqlDate(item.dueDate),
            session_date: dateFilter,
          },
          conn
        );
      }
    });
    return listMeetingActionItems(meetingId, userId, dateFilter ?? undefined);
  } finally {
    generating.delete(meetingId);
  }
}

export async function markActionItemConverted(
  meetingId: number,
  actionItemId: number,
  userId: number,
  taskId: number
) {
  await ensureMeetingActionItemsTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_action_items WHERE id = ? AND meeting_id = ? LIMIT 1`,
    [actionItemId, meetingId]
  );
  const item = rows[0];
  if (!item) throw new HttpError(404, "Action item not found");
  if (item.converted_task_id) {
    if (asNumber(item.converted_task_id) === taskId) {
      return mapItem(item);
    }
    throw new HttpError(409, "This action item was already converted.");
  }
  const task = await getTaskForUser(taskId, userId);
  const meeting = await getMeetingRow(meetingId);
  if (task.project_id !== asNumber(meeting.project_id)) {
    throw new HttpError(400, "Task does not belong to this meeting's project.");
  }
  const now = new Date();
  await getPool().execute(
    `UPDATE meeting_action_items
     SET converted_task_id = ?, updated_at = ?
     WHERE id = ? AND meeting_id = ? AND converted_task_id IS NULL`,
    [taskId, now, actionItemId, meetingId]
  );
  const [updated] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_action_items WHERE id = ? LIMIT 1`,
    [actionItemId]
  );
  if (!updated[0]) throw new HttpError(500, "Unable to mark action item converted.");
  return mapItem(updated[0]);
}
