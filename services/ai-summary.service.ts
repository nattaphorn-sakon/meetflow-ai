import { ApiError, GoogleGenAI, Type } from "@google/genai";
import { z } from "zod";

import { getPool } from "@/lib/db";
import { HttpError } from "@/lib/http";
import {
  asNumber,
  asString,
  ensureMeetingSummariesTable,
  getColumns,
  insertRow,
  pickCol,
} from "@/lib/schema";
import { assertMeetingParticipantOrOrganizer } from "@/services/meeting.service";
import { listMeetingTranscripts } from "@/services/transcription.service";
import type { RowDataPacket } from "mysql2";

export type MeetingAiSummary = {
  summary: string;
  generated_at: string | null;
  latest_transcript_at: string | null;
  stale: boolean;
  has_transcript: boolean;
};

const summaryResultSchema = z.object({
  summary: z.string().trim().min(1).optional(),
  summary_text: z.string().trim().min(1).optional(),
});

const generating = new Set<number>();

const CHUNK_INPUT_TOKENS = 60_000;
const FINAL_INPUT_TOKENS = 70_000;
const CHUNK_OVERLAP_TOKENS = 1_200;
const LLM_TIMEOUT_MS = 120_000;
const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";

const SYSTEM_PROMPT = `You are an intelligent AI meeting summarizer.

Read and understand the entire meeting transcript.

Generate a coherent and natural-language summary of what was actually discussed.

Do not simply copy transcript sentences.

Combine repeated or related statements into unified explanations.

Prioritize outcomes over narration. Clearly distinguish:
- topics that were merely demonstrated or tested
- confirmed findings and decisions
- assignments, deadlines, and next steps

Do not describe greetings, UI demonstrations, or test chatter as important
meeting content unless they produced a meaningful finding.

Remove greetings, filler words, duplicated information,
speech-to-text noise, and irrelevant conversational fragments.

Preserve meaningful details such as:

- important discussion topics
- problems
- explanations
- solutions
- technical findings
- responsibilities
- deadlines
- agreements
- unresolved issues
- future plans

Do not force the result into a fixed number of bullet points.

The summary may contain multiple paragraphs
and may be detailed when the meeting contains substantial information.

Do not shorten the summary at the cost of losing meaningful information.

Never invent facts, names, responsibilities, decisions, or deadlines.

Use the dominant language of the transcript.

Keep technical words such as:
API, Gemini, WebRTC, Frontend, Backend,
Dashboard, Transcript, LLM, and MeetFlow AI
in their natural form when appropriate.

Avoid repeating the same information in different wording.

Use a concise, readable structure in the transcript's dominant language:
1. A short overview paragraph
2. "Key points" with compact bullet lines when there are meaningful details
3. "Next steps" with compact bullet lines for confirmed work

Omit any empty section. Name the concrete deliverable, owner, and deadline
only when supported by the transcript.

Return JSON only:
{ "summary": "full natural meeting summary as readable paragraphs" }`;

const CHUNK_PROMPT = `${SYSTEM_PROMPT}

This is only one chronological part of a longer meeting.
Summarize this part thoroughly in natural paragraphs.
Do not omit meaningful content from this part.
Do not invent missing context from other parts.`;

const COMBINE_PROMPT = `${SYSTEM_PROMPT}

You will receive chronological part-summaries of one meeting.
Write ONE final coherent meeting summary.

Merge repeated topics across parts into a single discussion.
Keep chronological sense when it helps, but do not duplicate the same issue.
Preserve important details from every part.`;

function stamp(value: unknown): string | null {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function isStale(generatedAt: string | null, latestTranscriptAt: string | null) {
  if (!generatedAt || !latestTranscriptAt) return false;
  return new Date(latestTranscriptAt).getTime() > new Date(generatedAt).getTime() + 1000;
}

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
    return Math.min(a.length, b.length) / Math.max(a.length, b.length) >= 0.8;
  }
  return false;
}

function cleanTranscriptForAi(rows: { speaker_name: string; text: string }[]) {
  const cleaned: { speaker: string; text: string }[] = [];
  for (const row of rows) {
    const text = row.text.replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (isFillerLine(text)) continue;
    const speaker = row.speaker_name.trim() || "Participant";
    const previous = cleaned[cleaned.length - 1];
    if (previous && similarText(previous.text, text)) continue;
    if (previous && previous.speaker === speaker) {
      previous.text = `${previous.text} ${text}`.replace(/\s+/g, " ").trim();
      continue;
    }
    cleaned.push({ speaker, text });
  }
  return cleaned.map((row) => `${row.speaker}: ${row.text}`).join("\n");
}

function chunkTranscript(transcript: string, maxTokens: number) {
  const lines = transcript.split("\n").filter((line) => line.trim());
  if (!lines.length) return [];
  if (estimateTokens(transcript) <= maxTokens) return [transcript];

  const blocks: string[] = [];
  for (const line of lines) {
    const previous = blocks[blocks.length - 1];
    const speaker = line.split(":")[0]?.trim();
    const prevSpeaker = previous?.split(":")[0]?.trim();
    if (previous && speaker && speaker === prevSpeaker) {
      blocks[blocks.length - 1] = `${previous}\n${line}`;
      continue;
    }
    blocks.push(line);
  }

  const chunks: string[] = [];
  let current: string[] = [];
  let tokens = 0;
  const overlap: string[] = [];

  const flush = () => {
    if (!current.length) return;
    chunks.push(current.join("\n"));
    overlap.length = 0;
    let overlapTokens = 0;
    for (let i = current.length - 1; i >= 0; i -= 1) {
      const blockTokens = estimateTokens(current[i]);
      if (overlap.length && overlapTokens + blockTokens > CHUNK_OVERLAP_TOKENS) break;
      overlap.unshift(current[i]);
      overlapTokens += blockTokens;
    }
    current = [...overlap];
    tokens = overlapTokens;
  };

  for (const block of blocks) {
    const blockTokens = estimateTokens(block);
    if (current.length && tokens + blockTokens > maxTokens) {
      flush();
    }
    current.push(block);
    tokens += blockTokens;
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
    return { summary: trimmed };
  }
}

function geminiConfig() {
  const provider = (process.env.AI_PROVIDER || "").trim().toLowerCase();
  if (provider !== "gemini") {
    throw new HttpError(
      503,
      "AI summary needs Gemini. Set AI_PROVIDER=gemini in .env.local."
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      503,
      "AI summary needs a Gemini API key. Add GEMINI_API_KEY in .env.local."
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

function parseSummaryText(content: string) {
  const parsed = extractJson(content);
  if (typeof parsed === "string" && parsed.trim()) {
    return parsed.trim();
  }
  const result = summaryResultSchema.safeParse(parsed);
  const text = result.success
    ? (result.data.summary || result.data.summary_text || "").trim()
    : "";
  if (!text) {
    throw new HttpError(502, "Gemini returned an empty or invalid summary.");
  }
  return text;
}

function throwGeminiError(error: unknown): never {
  const name = error instanceof Error ? error.name : typeof error;
  const rawMessage = error instanceof Error ? error.message : String(error);
  const loggedStatus =
    error instanceof ApiError
      ? error.status
      : error && typeof error === "object" && "status" in error
        ? Number((error as { status?: unknown }).status)
        : null;
  console.error("[AI][Gemini Error]", {
    name,
    status: Number.isFinite(loggedStatus) ? loggedStatus : null,
    message: String(rawMessage).slice(0, 500),
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  });
  if (name === "TimeoutError" || name === "AbortError") {
    throw new HttpError(504, "Gemini timed out while generating the summary.");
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
      "Gemini is rate limited. Try generating the summary again shortly."
    );
  }
  throw new HttpError(503, "Gemini could not generate the meeting summary.");
}

async function generateGeminiSummary(input: {
  ai: GoogleGenAI;
  model: string;
  system: string;
  user: string;
  maxTokens: number;
  jsonMode: boolean;
}) {
  const response = await input.ai.models.generateContent({
    model: input.model,
    contents: input.user,
    config: {
      systemInstruction: input.system,
      temperature: 0.3,
      maxOutputTokens: input.maxTokens,
      abortSignal: AbortSignal.timeout(LLM_TIMEOUT_MS),
      ...(input.jsonMode
        ? {
            responseMimeType: "application/json" as const,
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                summary: { type: Type.STRING },
              },
              required: ["summary"],
            },
          }
        : {}),
    },
  });
  const content = response.text?.trim();
  if (!content) {
    throw new HttpError(502, "Gemini returned an empty or invalid summary.");
  }
  return parseSummaryText(content);
}

async function requestLlm(input: {
  system: string;
  user: string;
  maxTokens: number;
}): Promise<string> {
  const { apiKey, model } = geminiConfig();
  const ai = getGeminiClient(apiKey);

  try {
    return await generateGeminiSummary({
      ai,
      model,
      system: input.system,
      user: input.user,
      maxTokens: input.maxTokens,
      jsonMode: true,
    });
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (error instanceof ApiError && error.status === 400) {
      try {
        return await generateGeminiSummary({
          ai,
          model,
          system: input.system,
          user: input.user,
          maxTokens: input.maxTokens,
          jsonMode: false,
        });
      } catch (retryError) {
        if (retryError instanceof HttpError) throw retryError;
        return throwGeminiError(retryError);
      }
    }
    return throwGeminiError(error);
  }
}

async function summarizeCompleteTranscript(transcript: string) {
  const chunks = chunkTranscript(transcript, CHUNK_INPUT_TOKENS);
  if (chunks.length <= 1) {
    return requestLlm({
      system: SYSTEM_PROMPT,
      user: `Meeting transcript:\n\n${transcript}`,
      maxTokens: 16384,
    });
  }

  const partSummaries: string[] = [];
  for (let index = 0; index < chunks.length; index += 1) {
    const part = await requestLlm({
      system: CHUNK_PROMPT,
      user: `Internal meeting part ${index + 1} of ${chunks.length}. Do not mention part numbers in the summary.\n\n${chunks[index]}`,
      maxTokens: 8192,
    });
    partSummaries.push(part);
  }

  let combined = partSummaries.join("\n\n");
  if (estimateTokens(combined) > FINAL_INPUT_TOKENS) {
    const reduced: string[] = [];
    const groups = chunkTranscript(combined, CHUNK_INPUT_TOKENS);
    for (let index = 0; index < groups.length; index += 1) {
      reduced.push(
        await requestLlm({
          system: COMBINE_PROMPT,
          user: `Combined meeting parts:\n\n${groups[index]}`,
          maxTokens: 8192,
        })
      );
    }
    combined = reduced.join("\n\n");
  }

  return requestLlm({
    system: COMBINE_PROMPT,
    user: `Internal chronological notes from one meeting. Produce ONE final natural summary. Do not mention parts or chunks.\n\n${combined}`,
    maxTokens: 16384,
  });
}

function normalizedSessionDate(value?: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? "") ? value! : null;
}

async function latestTranscriptAt(
  meetingId: number,
  sessionDate?: string
): Promise<string | null> {
  const dateFilter = normalizedSessionDate(sessionDate);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT created_at
     FROM meeting_transcripts
     WHERE meeting_id = ? AND is_final = 1
       AND (? IS NULL OR DATE(created_at) = ?)
     ORDER BY created_at DESC, id DESC
     LIMIT 1`,
    [meetingId, dateFilter, dateFilter]
  );
  return stamp(rows[0]?.created_at);
}

function mapSummary(
  row: RowDataPacket | null,
  latestAt: string | null,
  hasTranscript: boolean
): MeetingAiSummary {
  if (!row) {
    return {
      summary: "",
      generated_at: null,
      latest_transcript_at: latestAt,
      stale: false,
      has_transcript: hasTranscript,
    };
  }
  const generatedAt = stamp(row.generated_at ?? row.updated_at ?? row.created_at);
  const summary = asString(row.summary_text || row.summary || row.overview);
  return {
    summary,
    generated_at: generatedAt,
    latest_transcript_at: latestAt,
    stale: isStale(generatedAt, latestAt),
    has_transcript: hasTranscript,
  };
}

export async function getMeetingAiSummary(
  meetingId: number,
  userId: number,
  sessionDate?: string
) {
  await ensureMeetingSummariesTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const dateFilter = normalizedSessionDate(sessionDate);
  const transcripts = await listMeetingTranscripts(
    meetingId,
    userId,
    dateFilter ?? undefined
  );
  const hasTranscript = transcripts.some((row) => row.text.trim());
  const latestAt = await latestTranscriptAt(meetingId, dateFilter ?? undefined);
  const [rows] = await getPool().execute<RowDataPacket[]>(
    `SELECT * FROM meeting_summaries
     WHERE meeting_id = ? AND (? IS NULL OR session_date = ?)
     ORDER BY session_date DESC, COALESCE(generated_at, updated_at) DESC
     LIMIT 1`,
    [meetingId, dateFilter, dateFilter]
  );
  return mapSummary(rows[0] ?? null, latestAt, hasTranscript);
}

export async function generateMeetingAiSummary(
  meetingId: number,
  userId: number,
  sessionDate?: string
) {
  const { getSystemSettings } = await import("@/services/system-settings.service");
  const settings = await getSystemSettings();
  if (!settings.aiSummaryProcessing) {
    throw new HttpError(403, "AI summary processing is disabled.");
  }
  await ensureMeetingSummariesTable();
  await assertMeetingParticipantOrOrganizer(meetingId, userId);
  const dateFilter = normalizedSessionDate(sessionDate);
  console.log("[AI] Provider:", process.env.AI_PROVIDER);
  console.log(
    "[AI] Gemini key configured:",
    Boolean(process.env.GEMINI_API_KEY)
  );
  if (generating.has(meetingId)) {
    throw new HttpError(409, "Summary is already being generated.");
  }
  generating.add(meetingId);
  try {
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

    const summary = await summarizeCompleteTranscript(source);
    const generatedAt = new Date();
    const columns = await getColumns("meeting_summaries");
    const [existing] = await getPool().execute<RowDataPacket[]>(
      `SELECT * FROM meeting_summaries
       WHERE meeting_id = ? AND (? IS NULL OR session_date = ?)
       ORDER BY COALESCE(generated_at, updated_at) DESC
       LIMIT 1`,
      [meetingId, dateFilter, dateFilter]
    );

    if (existing[0]) {
      const pk =
        (await pickCol("meeting_summaries", [
          "meeting_summary_id",
          "summary_id",
          "id",
        ])) ??
        "meeting_id";
      const sets: string[] = [];
      const params: Array<string | Date | number> = [];
      if (columns.has("transcript")) {
        sets.push("transcript = ?");
        params.push(source);
      }
      if (columns.has("summary_text")) {
        sets.push("summary_text = ?");
        params.push(summary);
      }
      if (columns.has("summary")) {
        sets.push("summary = ?");
        params.push(summary);
      }
      if (columns.has("generated_at")) {
        sets.push("generated_at = ?");
        params.push(generatedAt);
      }
      if (columns.has("updated_at")) {
        sets.push("updated_at = ?");
        params.push(generatedAt);
      }
      if (sets.length === 0) {
        throw new HttpError(500, "Unable to save meeting summary.");
      }
      params.push(asNumber(existing[0][pk] ?? meetingId));
      await getPool().execute(
        `UPDATE meeting_summaries SET ${sets.join(", ")} WHERE \`${pk}\` = ?`,
        params
      );
    } else {
      await insertRow("meeting_summaries", {
        meeting_id: meetingId,
        session_date: dateFilter,
        transcript: source,
        summary_text: summary,
        summary,
        generated_at: generatedAt,
        updated_at: generatedAt,
      });
    }

    const saved = await getMeetingAiSummary(
      meetingId,
      userId,
      dateFilter ?? undefined
    );
    if (!saved.summary) {
      throw new HttpError(500, "Unable to save meeting summary.");
    }
    return saved;
  } finally {
    generating.delete(meetingId);
  }
}
