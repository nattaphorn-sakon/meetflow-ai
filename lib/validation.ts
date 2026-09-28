import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required.")
  .email("Enter a valid email address.")
  .transform((value) => value.toLowerCase());

export const registerSchema = z
  .object({
    full_name: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    email: emailSchema,
    password: z.string().min(1, "Password is required."),
  })
  .transform((value) => {
    const fromParts = `${value.firstName ?? ""} ${value.lastName ?? ""}`.trim();
    const full_name = (value.full_name ?? fromParts).trim();
    return {
      full_name,
      email: value.email,
      password: value.password,
    };
  })
  .refine((value) => value.full_name.length > 0, {
    message: "All fields are required.",
  });

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
  remember: z.boolean().optional().default(false),
});

export const addMemberSchema = z.object({
  user_id: z.number().int().positive("User not found"),
});

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required."),
  description: z.string().optional().default(""),
});

export const patchWorkspaceSchema = z.object({
  name: z.string().trim().min(1).optional(),
  description: z.string().optional(),
});

export const patchWorkspaceMemberRoleSchema = z.object({
  role: z.enum(["owner", "member"]),
});

export const transferWorkspaceOwnerSchema = z.object({
  new_owner_user_id: z.coerce.number().int().positive(),
});

export const createProjectSchema = z.object({
  workspace_id: z
    .number({ error: "Please select a workspace." })
    .int("Please select a workspace.")
    .positive("Please select a workspace."),
  title: z.string().trim().min(1, "Project name is required."),
  description: z.string().optional().default(""),
  status: z.string().optional(),
  start_date: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
  member_ids: z
    .array(
      z
        .number({ error: "Selected member is invalid." })
        .int("Selected member is invalid.")
        .positive("Selected member is invalid.")
    )
    .optional()
    .default([]),
});

export const patchProjectSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  progress: z.number().optional(),
  start_date: z.string().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

export function isValidCalendarDate(value: string): boolean {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function clockToMinutes(value: string): number | null {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

export const createMeetingSchema = z.preprocess((raw) => {
  if (!raw || typeof raw !== "object") return raw;
  const body = raw as Record<string, unknown>;
  return {
    ...body,
    project_id: body.project_id ?? body.projectId,
    participant_ids: body.participant_ids ?? body.participantIds,
    meeting_date: body.meeting_date ?? body.date,
    start_time: body.start_time ?? body.time,
    ai_enabled: body.ai_enabled ?? body.aiEnabled,
  };
}, z.object({
  project_id: z.coerce.number().int().positive(),
  title: z.string().trim().min(1, "Meeting title is required."),
  description: z.string().optional().default(""),
  meeting_date: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  date: z.string().optional(),
  time: z.string().optional(),
  duration: z.string().optional(),
  participant_ids: z
    .array(z.coerce.number().int().positive())
    .min(1, "Select at least one participant."),
  ai_enabled: z.boolean().optional().default(true),
}).superRefine((value, ctx) => {
  const date = (value.meeting_date || value.date || "").trim();
  if (!isValidCalendarDate(date)) {
    ctx.addIssue({
      code: "custom",
      message: "A valid meeting date is required.",
      path: ["meeting_date"],
    });
  }
  const start = (value.start_time || value.time || "").trim();
  const startMinutes = clockToMinutes(start);
  if (startMinutes == null) {
    ctx.addIssue({
      code: "custom",
      message: "Start time is required.",
      path: ["start_time"],
    });
  }
  const end = (value.end_time || "").trim();
  const durationMinutes = Number.parseInt(String(value.duration ?? ""), 10);
  const hasDuration = Number.isFinite(durationMinutes) && durationMinutes > 0;
  const endMinutes = clockToMinutes(end);
  if (endMinutes == null && !hasDuration) {
    ctx.addIssue({
      code: "custom",
      message: "End time is required.",
      path: ["end_time"],
    });
  } else if (endMinutes != null && startMinutes != null && endMinutes <= startMinutes) {
    ctx.addIssue({
      code: "custom",
      message: "End time must be after start time.",
      path: ["end_time"],
    });
  }
}));

export const patchMeetingSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  notes: z.string().max(100_000, "Meeting notes are too long.").optional(),
  meeting_date: z.string().optional(),
  start_time: z.string().optional(),
  end_time: z.string().optional(),
  status: z.string().optional(),
  ai_enabled: z.boolean().optional(),
}).superRefine((value, ctx) => {
  if (value.meeting_date !== undefined && !isValidCalendarDate(value.meeting_date)) {
    ctx.addIssue({
      code: "custom",
      message: "A valid meeting date is required.",
      path: ["meeting_date"],
    });
  }
  if (
    value.start_time &&
    value.end_time &&
    clockToMinutes(value.end_time) != null &&
    clockToMinutes(value.start_time) != null &&
    (clockToMinutes(value.end_time) as number) <= (clockToMinutes(value.start_time) as number)
  ) {
    ctx.addIssue({
      code: "custom",
      message: "End time must be after start time.",
      path: ["end_time"],
    });
  }
});

export const createTaskSchema = z.object({
  project_id: z.number().int().positive(),
  title: z.string().trim().min(1, "Task title is required."),
  description: z.string().optional().default(""),
  status: z.string().optional(),
  priority: z.string().optional(),
  assigned_to: z.number().int().positive().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

export const patchTaskSchema = z.object({
  title: z.string().trim().min(1).optional(),
  description: z.string().optional(),
  status: z.string().optional(),
  priority: z.string().optional(),
  assigned_to: z.number().int().positive().optional().nullable(),
  due_date: z.string().optional().nullable(),
});

export const createTaskCommentSchema = z.object({
  body: z.string().trim().min(1, "Comment is required.").max(4000),
});

export const profilePatchSchema = z.object({
  full_name: z.string().optional(),
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  job_title: z.string().optional().nullable(),
  jobTitle: z.string().optional().nullable(),
  timezone: z
    .string()
    .optional()
    .nullable()
    .transform((value) => (value == null ? value : value.trim())),
  profile_image: z.string().nullable().optional(),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, "Current password is required."),
  new_password: z.string().min(1, "New password is required."),
});

export const summarySchema = z.object({
  transcript: z.string().optional().default(""),
  summary: z.string().optional().default(""),
  key_points: z.union([z.string(), z.array(z.string())]).optional(),
});

export const actionItemSchema = z.object({
  text: z.string().trim().min(1, "Action item text is required."),
});

export const meetingChatMessageSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message is required.")
    .max(2000, "Message is too long."),
});

export const meetingTranscriptSchema = z.object({
  text: z.string().trim().min(1, "Transcript text is required.").max(8000),
  started_at: z.string().optional().nullable(),
  ended_at: z.string().optional().nullable(),
});

export const convertActionItemSchema = z.object({
  project_id: z.number().int().positive().optional(),
  title: z.string().optional(),
  due_date: z.string().optional().nullable(),
  assigned_to: z.number().int().positive().optional().nullable(),
});

export const markActionItemConvertedSchema = z.object({
  task_id: z.number().int().positive(),
});

export const attachmentSchema = z.object({
  file_name: z.string().trim().min(1, "File name is required."),
  file_url: z.string().optional().nullable(),
  mime_type: z.string().optional().nullable(),
  file_size: z.number().optional().nullable(),
  related_type: z.enum(["project", "meeting", "task"]),
  related_id: z.number().int().positive(),
});

export const exportReportSchema = z.object({
  reportType: z.enum([
    "workspace",
    "project",
    "tasks",
    "meetings",
    "members",
    "full",
  ]),
  workspaceId: z.number().int().positive(),
  projectId: z.number().int().positive().nullable().optional(),
  status: z.string().optional().nullable(),
  priority: z.string().optional().nullable(),
  assigneeId: z.number().int().positive().nullable().optional(),
  taskIds: z.array(z.number().int().positive()).optional().default([]),
  taskScope: z.enum(["all", "selected"]).optional().default("all"),
  meetingStatus: z.string().optional().nullable(),
  dateRange: z
    .object({
      type: z.enum(["all", "this_week", "this_month", "this_year", "custom"]),
      start: z.string().optional().nullable(),
      end: z.string().optional().nullable(),
    })
    .optional()
    .default({ type: "all" }),
});
