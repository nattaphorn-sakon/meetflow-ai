
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import CreateTaskModal from "@/app/components/task/CreateTaskModal";
import { useApp } from "@/app/context/AppContext";
import { useToast } from "@/app/components/ui/Toast";
import { assigneeCandidates } from "@/app/lib/assignee-options";

import {
  Video,
  Music,
  Calendar,
  Clock,
  Sparkles,
  FileText,
  Play,
  Trash2,
  Search,
  Download,
  User,
  ListChecks,
  History,
  RefreshCw,
  Info,
} from "lucide-react";

// Temporary recordings
const recordings = [
  {
    id: 1,
    title: "Project Planning",
    fileName: "Project Planning.mp4",
    type: "video",
    duration: "24:36",
    date: "06/12/2026",
    status: "Completed",
  },
  {
    id: 2,
    title: "Team Discussion",
    fileName: "Team Discussion.mp3",
    type: "audio",
    duration: "12:45",
    date: "05/12/2026",
    status: "Completed",
  },
  {
    id: 3,
    title: "Weekly Review",
    fileName: "Weekly Review.m4a",
    type: "audio",
    duration: "08:20",
    date: "04/12/2026",
    status: "Processing",
  },
];

// Temporary transcript
const transcript = [
  {
    id: 1,
    speaker: "Speaker 1",
    time: "00:00",
    text: "วันนี้เราจะมาวางแผนพัฒนาระบบ Dashboard ของโปรเจกต์",
  },
  {
    id: 2,
    speaker: "Speaker 2",
    time: "00:15",
    text: "ส่วน Backend จะรับผิดชอบการเชื่อมต่อ REST API",
  },
  {
    id: 3,
    speaker: "Speaker 1",
    time: "00:38",
    text: "ก่อนส่งมอบอย่าลืมทดสอบระบบด้วยนะ",
  },
  {
    id: 4,
    speaker: "Speaker 2",
    time: "01:05",
    text: "โอเคค่ะ จะเริ่มดำเนินการและอัปเดตความคืบหน้าให้ทราบ",
  },
];

// Temporary action items
const actionItems = [
  {
    id: 1,
    title: "พัฒนาหน้า Dashboard",
    description: "ออกแบบและพัฒนาหน้า Dashboard ของระบบ",
  },
  {
    id: 2,
    title: "เชื่อมต่อ REST API",
    description: "พัฒนา Backend และเชื่อมต่อ REST API",
  },
  {
    id: 3,
    title: "ทดสอบระบบก่อนส่งมอบ",
    description: "ตรวจสอบการทำงานและแก้ไขข้อผิดพลาด",
  },
];

const cardClass =
  "rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-card)] p-5 sm:p-6";

const primaryButton =
  "flex items-center justify-center gap-2 rounded-full bg-[#155DFC] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#1249D8] disabled:cursor-not-allowed disabled:opacity-50";

export default function RecordingDetailPage() {
  const params = useParams<{ id: string }>();

  const { projects, directory } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState("");

  const [showFullTranscript, setShowFullTranscript] =
    useState(false);

  const [converting, setConverting] = useState<
    (typeof actionItems)[number] | null
  >(null);

  const [selectedProjectId, setSelectedProjectId] =
    useState<number | null>(null);

  // Selected project
  const selectedProject =
    projects.find(
      (project) => project.id === selectedProjectId
    ) ?? null;

  // Project members
  const members = selectedProject
    ? assigneeCandidates(directory, selectedProject)
    : [];

  // Project options
  const projectOptions = projects.map((project) => ({
    id: project.id,
    title:
      "title" in project && typeof project.title === "string"
        ? project.title
        : "name" in project && typeof project.name === "string"
          ? project.name
          : `Project ${project.id}`,
  }));

  // Find recording
  const recording = recordings.find(
    (item) => item.id === Number(params.id)
  );

  // Search transcript
  const filteredTranscript = transcript.filter((item) =>
    `${item.speaker} ${item.text} ${item.time}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const visibleTranscript =
    showFullTranscript || query.trim()
      ? filteredTranscript
      : filteredTranscript.slice(0, 3);

  // Download transcript
  const downloadTranscript = () => {
    const content = transcript
      .map(
        (item) =>
          `[${item.time}] ${item.speaker}: ${item.text}`
      )
      .join("\n\n");

    const blob = new Blob([content], {
      type: "text/plain;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `demo-transcript-${recording?.id}.txt`;
    link.click();

    URL.revokeObjectURL(url);
  };

  // Open Create Task Modal
  const openTaskModal = (
  item: (typeof actionItems)[number]
) => {
  setSelectedProjectId(null);
  setConverting(item);
};

  // Close Create Task Modal
  const closeTaskModal = () => {
    setConverting(null);
    setSelectedProjectId(null);
  };

  // Recording not found
  if (!recording) {
    return (
      <div className="p-6">
        <div className={`${cardClass} py-16 text-center`}>
          <FileText
            size={36}
            className="mx-auto text-gray-400"
          />

          <h2 className="mt-4 text-lg font-semibold text-[var(--mf-text)]">
            Recording not found
          </h2>

          <Link
            href="/ai-studio/history"
            className="mt-4 inline-block text-sm text-[#155DFC]"
          >
            Back to History
          </Link>
        </div>
      </div>
    );
  }

  const isCompleted = recording.status === "Completed";

  return (
    <div className="space-y-6 p-4 sm:p-6">

      {/* Recording Header */}
      <section className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-4">

          <div className="flex min-w-0 items-center gap-4">

            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#EAF1FF] text-[#155DFC]">
              {recording.type === "video" ? (
                <Video size={28} />
              ) : (
                <Music size={28} />
              )}
            </div>

            <div className="min-w-0">
              <h1 className="break-words text-2xl font-bold text-[var(--mf-text)] sm:text-3xl">
                {recording.title}
              </h1>

              <div className="mt-2 flex flex-wrap items-center gap-3">

                <span className="text-sm text-[var(--mf-muted)]">
                  {recording.fileName}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${
                    isCompleted
                      ? "bg-green-50 text-green-600"
                      : "bg-blue-50 text-blue-600"
                  }`}
                >
                  {recording.status}
                </span>

              </div>
            </div>
          </div>

          {/* Header Buttons */}
          <div className="flex flex-wrap items-center gap-3">

            <Link
              href="/ai-studio/history"
              className="flex items-center gap-2 rounded-xl border border-[var(--mf-border)] px-4 py-2.5 text-sm text-[var(--mf-text)] hover:bg-[var(--mf-subtle)]"
            >
              <History size={16} />
              History
            </Link>

            <button
              type="button"
              disabled
              title="Database is not connected yet"
              className="flex cursor-not-allowed items-center gap-2 rounded-xl border border-red-200 px-4 py-2.5 text-sm text-red-500 opacity-50"
            >
              <Trash2 size={16} />
              Delete
            </button>

          </div>
        </div>

        {/* Recording Metadata */}
        <div className="mt-7 flex flex-wrap items-center gap-5 text-sm text-[var(--mf-muted)]">

          <span className="flex items-center gap-2">
            <Calendar size={16} />
            {recording.date}
          </span>

          <span className="flex items-center gap-2">
            <Clock size={16} />
            {recording.duration}
          </span>

          <span className="flex items-center gap-2 capitalize">
            {recording.type === "video" ? (
              <Video size={16} />
            ) : (
              <Music size={16} />
            )}
            {recording.type}
          </span>

        </div>
      </section>

      {/* Preview Notice */}
      <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-xs text-blue-700">
        <Info size={16} className="shrink-0" />

        Preview mode — sample content for UI testing.
        Media files and AI services are not connected yet.
      </div>

      {/* Main Content */}
      <div className="grid items-start gap-6 xl:grid-cols-[2fr_1fr]">

        {/* Left Column */}
        <div className="min-w-0 space-y-6">

          {/* Recording Information */}
          <section className={cardClass}>

            <h2 className="text-xl font-semibold text-[var(--mf-text)]">
              Recording Information
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-5">

              <div>
                <p className="text-sm text-[var(--mf-muted)]">
                  File type
                </p>

                <p className="mt-1 font-medium capitalize text-[var(--mf-text)]">
                  {recording.type}
                </p>
              </div>

              <div>
                <p className="text-sm text-[var(--mf-muted)]">
                  Duration
                </p>

                <p className="mt-1 font-medium text-[var(--mf-text)]">
                  {recording.duration}
                </p>
              </div>

              <div>
                <p className="text-sm text-[var(--mf-muted)]">
                  Upload date
                </p>

                <p className="mt-1 font-medium text-[var(--mf-text)]">
                  {recording.date}
                </p>
              </div>

              <div>
                <p className="text-sm text-[var(--mf-muted)]">
                  File name
                </p>

                <p className="mt-1 break-all font-medium text-[var(--mf-text)]">
                  {recording.fileName}
                </p>
              </div>

            </div>

            {/* Media Preview */}
            <div
              className={`mt-6 flex flex-col items-center justify-center rounded-2xl border border-[var(--mf-border)] bg-[var(--mf-subtle)] ${
                recording.type === "video"
                  ? "aspect-video"
                  : "min-h-32"
              }`}
            >

              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF1FF] text-[#155DFC]">

                {recording.type === "video" ? (
                  <Play size={26} />
                ) : (
                  <Music size={26} />
                )}

              </div>

              <p className="mt-3 text-sm font-medium text-[var(--mf-text)]">
                {recording.type === "video"
                  ? "Video Preview"
                  : "Audio Preview"}
              </p>

              <p className="mt-1 text-xs text-[var(--mf-muted)]">
                Media playback is not connected yet.
              </p>

            </div>
          </section>

          {/* AI Summary */}
          <section className={cardClass}>

            <div className="flex flex-wrap items-center justify-between gap-3">

              <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--mf-text)]">

                <Sparkles
                  size={22}
                  className="text-[#155DFC]"
                />

                AI Summary
              </h2>

              <button
                type="button"
                disabled
                className={primaryButton}
              >
                <RefreshCw size={15} />
                Regenerate Summary
              </button>

            </div>

            {isCompleted ? (
              <div className="mt-6 space-y-5">

                <p className="text-sm leading-7 text-[var(--mf-text)]">
                  ทีมประชุมเพื่อวางแผนการพัฒนาระบบ Dashboard
                  และ REST API โดยกำหนดขอบเขตการทำงาน
                  พร้อมทั้งเตรียมทดสอบระบบก่อนส่งมอบ
                  เพื่อให้การดำเนินงานเป็นไปตามเป้าหมาย
                </p>

                {/* Key Points */}
                <div>

                  <h3 className="font-semibold text-[var(--mf-text)]">
                    Key Points
                  </h3>

                  <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[var(--mf-text)]">

                    <li>
                      พัฒนาหน้า Dashboard ของระบบ
                    </li>

                    <li>
                      เชื่อมต่อ Backend และ REST API
                    </li>

                    <li>
                      ตรวจสอบและทดสอบระบบก่อนส่งมอบ
                    </li>

                  </ul>
                </div>

                {/* Next Steps */}
                <div>

                  <h3 className="font-semibold text-[var(--mf-text)]">
                    Next Steps
                  </h3>

                  <p className="mt-2 text-sm leading-7 text-[var(--mf-text)]">
                    สมาชิกในทีมดำเนินงานตามหน้าที่
                    และรายงานความคืบหน้าของงานที่ได้รับมอบหมาย
                  </p>

                </div>

              </div>
            ) : (
              <p className="mt-6 text-sm text-[var(--mf-muted)]">
                Summary will be available after transcription.
              </p>
            )}

            {/* Action Items */}
            <div className="mt-6 border-t border-[var(--mf-border)] pt-5">

              <h3 className="flex items-center gap-2 font-semibold text-[var(--mf-text)]">

                <ListChecks
                  size={19}
                  className="text-[#155DFC]"
                />

                Action Items
              </h3>

              {isCompleted ? (
                <div className="mt-4 space-y-3">

                  {actionItems.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[var(--mf-border)] p-4"
                    >

                      <h4 className="text-sm font-semibold text-[var(--mf-text)]">
                        {item.title}
                      </h4>

                      <p className="mt-2 text-sm leading-6 text-[var(--mf-muted)]">
                        {item.description}
                      </p>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                        <div className="space-y-2 text-xs text-[var(--mf-muted)]">

                          <span className="flex items-center gap-2">
                            <User size={14} />
                            Not assigned
                          </span>

                          <span className="flex items-center gap-2">
                            <Calendar size={14} />
                            No due date
                          </span>

                        </div>

                        <button
                          type="button"
                          onClick={() => openTaskModal(item)}
                          className={primaryButton}
                        >
                          Convert to Task
                        </button>

                      </div>
                    </div>
                  ))}

                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--mf-muted)]">
                  No action items available yet.
                </p>
              )}

            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="min-w-0 space-y-6">

          {/* Recent Activity */}
          <section className={cardClass}>

            <h2 className="text-xl font-semibold text-[var(--mf-text)]">
              Recent Activity
            </h2>

            <p className="mt-4 text-sm text-[var(--mf-muted)]">
              {isCompleted ? "3 Activities" : "1 Activity"}
            </p>

            <div className="mt-5 space-y-5">

              {[
                ...(isCompleted
                  ? [
                      "AI Summary generated",
                      "Transcription completed",
                    ]
                  : []),
                "Recording uploaded",
              ].map((activity) => (
                <div key={activity}>

                  <p className="text-sm font-medium text-[var(--mf-text)]">
                    {activity}
                  </p>

                  <p className="mt-1 text-xs text-[var(--mf-muted)]">
                    {recording.date}
                  </p>

                </div>
              ))}

            </div>
          </section>

          {/* Transcript */}
          <section className={cardClass}>

            <div className="flex items-center justify-between gap-3">

              <h2 className="text-xl font-semibold text-[var(--mf-text)]">
                Transcript
              </h2>

              <button
                type="button"
                disabled={!isCompleted}
                onClick={downloadTranscript}
                title="Download sample transcript"
                aria-label="Download transcript"
                className="rounded-lg border border-[var(--mf-border)] p-2.5 text-[#155DFC] hover:bg-[#EAF1FF] disabled:opacity-40"
              >
                <Download size={17} />
              </button>

            </div>

            {isCompleted ? (
              <>

                {/* Search Transcript */}
                <div className="relative mt-5">

                  <Search
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    value={query}
                    onChange={(event) =>
                      setQuery(event.target.value)
                    }
                    placeholder="Search transcript..."
                    className="h-10 w-full rounded-xl border border-[var(--mf-border)] bg-[var(--mf-card)] pl-10 pr-3 text-sm text-[var(--mf-text)] outline-none focus:border-[#3B5BFF]"
                  />

                </div>

                {/* Transcript Messages */}
                <div className="mt-5 max-h-[600px] space-y-5 overflow-y-auto">

                  {visibleTranscript.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-3"
                    >

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EAF1FF] text-[#155DFC]">

                        <User size={17} />

                      </div>

                      <div className="min-w-0 flex-1">

                        <div className="flex flex-wrap items-center gap-2">

                          <p className="text-sm font-semibold text-[var(--mf-text)]">
                            {item.speaker}
                          </p>

                          <span className="text-xs text-[var(--mf-muted)]">
                            {item.time}
                          </span>

                        </div>

                        <p className="mt-1 break-words text-sm leading-6 text-[var(--mf-text)]">
                          {item.text}
                        </p>

                      </div>
                    </div>
                  ))}

                  {visibleTranscript.length === 0 && (
                    <p className="py-5 text-center text-sm text-[var(--mf-muted)]">
                      No matching transcript found.
                    </p>
                  )}

                </div>

                {/* View More */}
                {!query.trim() && transcript.length > 3 && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowFullTranscript(
                        (current) => !current
                      )
                    }
                    className="mt-5 text-sm font-medium text-[#155DFC] hover:underline"
                  >
                    {showFullTranscript
                      ? "View less"
                      : `View more (${transcript.length - 3})`}
                  </button>
                )}

              </>
            ) : (
              <p className="mt-5 text-sm text-[var(--mf-muted)]">
                Transcription is not available yet.
              </p>
            )}

          </section>
        </div>
      </div>

      {/* Create Task Modal */}
      {converting && (
        <CreateTaskModal
          key={converting.id}
          isOpen={true}
          onClose={closeTaskModal}
          members={members}
          projects={projectOptions}
          projectId={selectedProjectId}
          onProjectIdChange={setSelectedProjectId}
          showDescription
          showStatus
          defaults={{
            title: converting.title,
            description: converting.description,
            assigneeUserId: null,
            dueDate: "",
            status: "To Do",
            priority: "Medium",
          }}
          onCreateTask={async () => {
            showToast(
              "Preview mode: Task integration is not connected yet.",
              "error"
            );

            return false;
          }}
        />
      )}

    </div>
  );
}
