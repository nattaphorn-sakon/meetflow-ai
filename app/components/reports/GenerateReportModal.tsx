"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  ChevronDown,
  FolderKanban,
  Layers,
  ListTodo,
  Search,
  Users,
  Video,
} from "lucide-react";

import Modal from "@/app/components/ui/Modal";
import SearchableSelect from "@/app/components/ui/SearchableSelect";
import WorkspaceSelect from "@/app/components/reports/WorkspaceSelect";
import ProjectSelect from "@/app/components/reports/ProjectSelect";
import { useApp } from "@/app/context/AppContext";
import { api, type MemberDto } from "@/app/lib/api";
import { useToast } from "@/app/components/ui/Toast";

type ReportType = "workspace" | "project" | "tasks" | "meetings" | "members" | "full";
type DateType = "all" | "this_week" | "this_month" | "this_year" | "custom";

type GenerateReportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onExported: () => void;
};

const FULL_INCLUDES = [
  "Overview",
  "Projects",
  "Members",
  "Meetings",
  "Tasks",
  "AI Summaries",
] as const;

const REPORT_TYPES: Array<{
  id: ReportType;
  title: string;
  description: string;
  icon: typeof ListTodo;
}> = [
  { id: "workspace", title: "Workspace", description: "Workspace overview", icon: Building2 },
  { id: "project", title: "Project", description: "Project progress", icon: FolderKanban },
  { id: "tasks", title: "Tasks", description: "Tasks and assignments", icon: ListTodo },
  { id: "meetings", title: "Meetings", description: "Meeting activity", icon: Video },
  { id: "members", title: "Members", description: "Team activity", icon: Users },
  { id: "full", title: "Full Workspace", description: "Complete report", icon: Layers },
];

const TYPE_LABELS: Record<ReportType, string> = {
  workspace: "Workspace",
  project: "Project",
  tasks: "Tasks",
  meetings: "Meetings",
  members: "Members",
  full: "Full Workspace",
};

const selectedCard = "border-blue-600 bg-blue-50 ring-1 ring-blue-600";
const idleCard = "border-[var(--mf-border)] bg-[var(--mf-card)] hover:border-blue-300";

async function downloadBlob(response: Response, fallbackName: string) {
  const blob = await response.blob();
  const header = response.headers.get("Content-Disposition") || "";
  const match = header.match(/filename="([^"]+)"/);
  const name = match?.[1] || fallbackName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function ChoiceCard({
  selected,
  onClick,
  children,
  className = "",
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-xl border text-left transition ${selected ? selectedCard : idleCard} ${className}`}
    >
      {children}
    </button>
  );
}

export default function GenerateReportModal({
  isOpen,
  onClose,
  onExported,
}: GenerateReportModalProps) {
  const { workspaces, projects, tasks, activeWorkspaceId } = useApp();
  const { showToast } = useToast();
  const [reportType, setReportType] = useState<ReportType>("tasks");
  const [workspaceId, setWorkspaceId] = useState(activeWorkspaceId);
  const [projectId, setProjectId] = useState("all");
  const [status, setStatus] = useState("all");
  const [priority, setPriority] = useState("all");
  const [assigneeId, setAssigneeId] = useState("all");
  const [meetingStatus, setMeetingStatus] = useState("all");
  const [customizeTasks, setCustomizeTasks] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<number[]>([]);
  const [dateType, setDateType] = useState<DateType>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [members, setMembers] = useState<MemberDto[]>([]);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [selectSpecificTasks, setSelectSpecificTasks] = useState(false);
  const [taskQuery, setTaskQuery] = useState("");
  const [includes, setIncludes] = useState<string[]>([...FULL_INCLUDES]);

  const resetForm = () => {
    setReportType("tasks");
    setWorkspaceId(activeWorkspaceId);
    setProjectId("all");
    setStatus("all");
    setPriority("all");
    setAssigneeId("all");
    setMeetingStatus("all");
    setCustomizeTasks(false);
    setSelectedTaskIds([]);
    setDateType("all");
    setStartDate("");
    setEndDate("");
    setError("");
    setAdvancedOpen(false);
    setSelectSpecificTasks(false);
    setTaskQuery("");
    setIncludes([...FULL_INCLUDES]);
  };

  useEffect(() => {
    if (isOpen) resetForm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    const id = /^\d+$/.test(workspaceId) ? Number(workspaceId) : undefined;
    if (!id || id <= 0) {
      setMembers([]);
      return;
    }
    let cancelled = false;
    void api.workspaceMembers(id).then((result) => {
      if (cancelled) return;
      setMembers(result.ok && result.data ? result.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, [workspaceId]);

  const workspaceProjects = useMemo(
    () => projects.filter((item) => item.workspaceId === workspaceId),
    [projects, workspaceId]
  );

  const scopedTasks = useMemo(() => {
    return tasks.filter((task) => {
      const project = projects.find((item) => item.id === task.projectId || item.title === task.project);
      if (project && project.workspaceId !== workspaceId) return false;
      if (projectId !== "all" && String(task.projectId) !== projectId) return false;
      return true;
    });
  }, [tasks, projects, workspaceId, projectId]);

  const visibleTasks = useMemo(() => {
    const q = taskQuery.trim().toLowerCase();
    if (!q) return scopedTasks;
    return scopedTasks.filter((task) => task.title.toLowerCase().includes(q));
  }, [scopedTasks, taskQuery]);

  const selectedWorkspace = workspaces.find((item) => item.id === workspaceId);
  const selectedProject = workspaceProjects.find((item) => String(item.id) === projectId);
  const needsProject = ["project", "tasks", "meetings"].includes(reportType);
  const hasAdvanced = ["project", "tasks", "meetings"].includes(reportType);

  const changeWorkspace = (nextId: string) => {
    setWorkspaceId(nextId);
    setProjectId("all");
    setSelectedTaskIds([]);
    setAssigneeId("all");
  };

  const summary = useMemo(() => {
    const parts = [TYPE_LABELS[reportType], selectedWorkspace?.name || "Workspace"];
    if (needsProject) {
      parts.push(projectId === "all" ? "All Projects" : selectedProject?.title || "Project");
    }
    if (reportType === "tasks") {
      parts.push(customizeTasks || selectSpecificTasks ? "Customize" : "All Tasks");
    }
    return parts.filter(Boolean).join(" • ");
  }, [
    reportType,
    selectedWorkspace?.name,
    needsProject,
    projectId,
    selectedProject?.title,
    customizeTasks,
    selectSpecificTasks,
  ]);

  const handleExport = async () => {
    setError("");
    if (!workspaceId) {
      setError("Select a workspace.");
      return;
    }
    if (selectSpecificTasks && selectedTaskIds.length === 0) {
      setError("No data available for the selected report.");
      return;
    }
    if (reportType === "full" && includes.length === 0) {
      setError("Select at least one sheet to include.");
      return;
    }
    setExporting(true);
    const body = {
      reportType,
      workspaceId: Number(workspaceId),
      projectId: projectId === "all" ? null : Number(projectId),
      status: status === "all" ? null : status,
      priority: priority === "all" ? null : priority,
      assigneeId: assigneeId === "all" ? null : Number(assigneeId),
      taskIds: selectSpecificTasks ? selectedTaskIds : [],
      taskScope: selectSpecificTasks ? "selected" : "all",
      meetingStatus: meetingStatus === "all" ? null : meetingStatus,
      dateRange: {
        type: dateType,
        start: startDate || null,
        end: endDate || null,
      },
    };
    const response = await fetch("/api/reports/export", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setExporting(false);
    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { message?: string };
      setError(payload.message || "No data available for the selected report.");
      return;
    }
    await downloadBlob(response, "meetflow-report.xlsx");
    showToast("Report exported");
    onExported();
    onClose();
  };

  const filterSelect = (
    value: string,
    onChange: (value: string) => void,
    options: Array<{ value: string; label: string }>
  ) => (
    <SearchableSelect
      value={value}
      onChange={onChange}
      searchable={options.length > 8}
      searchPlaceholder="Search..."
      options={options}
    />
  );

  const advancedFilters = (
    <div className="rounded-xl border border-[var(--mf-border)]">
      <button
        type="button"
        onClick={() => setAdvancedOpen((open) => !open)}
        className="flex h-[52px] w-full items-center justify-between rounded-xl px-4 text-[15px] font-semibold"
      >
        Advanced filters (Optional)
        <ChevronDown size={16} className={`transition ${advancedOpen ? "rotate-180" : ""}`} />
      </button>
      {advancedOpen ? (
        <div className="space-y-3 border-t border-[var(--mf-border)] px-4 py-3">
          {reportType === "tasks" ? (
            <>
              <label className="block text-base font-semibold">
                Status
                <div className="mt-2">
                  {filterSelect(status, setStatus, [
                    { value: "all", label: "All" },
                    { value: "todo", label: "To Do" },
                    { value: "in_progress", label: "In Progress" },
                    { value: "done", label: "Completed" },
                  ])}
                </div>
              </label>
              <label className="block text-base font-semibold">
                Priority
                <div className="mt-2">
                  {filterSelect(priority, setPriority, [
                    { value: "all", label: "All" },
                    { value: "low", label: "Low" },
                    { value: "medium", label: "Medium" },
                    { value: "high", label: "High" },
                  ])}
                </div>
              </label>
              <label className="block text-base font-semibold">
                Assignee
                <div className="mt-2">
                  {filterSelect(assigneeId, setAssigneeId, [
                    { value: "all", label: "All Members" },
                    ...members.map((member) => ({
                      value: String(member.user_id),
                      label: member.full_name,
                    })),
                  ])}
                </div>
              </label>
            </>
          ) : null}

          {reportType === "project" ? (
            <label className="block text-base font-semibold">
              Status
              <div className="mt-2">
                {filterSelect(status, setStatus, [
                  { value: "all", label: "All" },
                  { value: "planning", label: "Planning" },
                  { value: "in_progress", label: "In Progress" },
                  { value: "at_risk", label: "At Risk" },
                  { value: "completed", label: "Completed" },
                ])}
              </div>
            </label>
          ) : null}

          {reportType === "meetings" ? (
            <label className="block text-base font-semibold">
              Status
              <div className="mt-2">
                {filterSelect(meetingStatus, setMeetingStatus, [
                  { value: "all", label: "All" },
                  { value: "upcoming", label: "Scheduled" },
                  { value: "in_progress", label: "Ongoing" },
                  { value: "completed", label: "Completed" },
                  { value: "cancelled", label: "Cancelled" },
                ])}
              </div>
            </label>
          ) : null}

          <label className="block text-base font-semibold">
            Date Range
            <div className="mt-2">
              {filterSelect(dateType, (value) => setDateType(value as DateType), [
                { value: "all", label: "All time" },
                { value: "this_week", label: "This week" },
                { value: "this_month", label: "This month" },
                { value: "custom", label: "Custom" },
              ])}
            </div>
          </label>
          {dateType === "custom" ? (
            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                className="h-[52px] rounded-xl border border-[var(--mf-border)] px-3 text-[15px]"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
              <input
                type="date"
                className="h-[52px] rounded-xl border border-[var(--mf-border)] px-3 text-[15px]"
                value={endDate}
                onChange={(event) => setEndDate(event.target.value)}
              />
            </div>
          ) : null}

          {reportType === "tasks" ? (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  checked={selectSpecificTasks}
                  onChange={(event) => {
                    setSelectSpecificTasks(event.target.checked);
                    if (!event.target.checked) setSelectedTaskIds([]);
                  }}
                />
                Specific Tasks
              </label>
              {selectSpecificTasks ? (
                <div className="space-y-2 rounded-xl border border-[var(--mf-border)] p-3">
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      value={taskQuery}
                      onChange={(event) => setTaskQuery(event.target.value)}
                      placeholder="Search tasks"
                      className="h-10 w-full rounded-full border border-[var(--mf-border)] pl-9 pr-4 text-sm outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="text-xs font-semibold text-blue-600"
                      onClick={() => setSelectedTaskIds(scopedTasks.map((task) => task.id))}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className="text-xs font-semibold text-gray-500"
                      onClick={() => setSelectedTaskIds([])}
                    >
                      Clear
                    </button>
                  </div>
                  <div className="max-h-36 space-y-2 overflow-y-auto">
                    {visibleTasks.length === 0 ? (
                      <p className="text-sm text-gray-500">No tasks found.</p>
                    ) : (
                      visibleTasks.map((task) => (
                        <label key={task.id} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={selectedTaskIds.includes(task.id)}
                            onChange={(event) => {
                              setSelectedTaskIds((current) =>
                                event.target.checked
                                  ? [...current, task.id]
                                  : current.filter((id) => id !== task.id)
                              );
                            }}
                          />
                          {task.title}
                        </label>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Generate Report"
      compact
      panelClassName="flex max-h-[90vh] w-[calc(100vw-24px)] flex-col sm:w-[calc(100vw-40px)] lg:w-[720px] lg:max-w-[calc(100vw-48px)] rounded-2xl"
      footer={
        <div>
          {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-[50px] flex-1 rounded-full border text-base font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={exporting || !workspaceId}
              className="h-[50px] flex-1 rounded-full bg-blue-600 text-base font-semibold text-white disabled:opacity-60"
            >
              {exporting ? "Exporting..." : "Export Excel"}
            </button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <p className="mb-2 text-base font-semibold">What do you want to report?</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {REPORT_TYPES.map((item) => {
              const Icon = item.icon;
              return (
                <ChoiceCard
                  key={item.id}
                  selected={reportType === item.id}
                  className="box-border flex h-[68px] min-h-[68px] items-center px-3.5"
                  onClick={() => {
                    setReportType(item.id);
                    setStatus("all");
                    setAdvancedOpen(item.id === "tasks" && customizeTasks);
                    if (item.id !== "tasks") {
                      setCustomizeTasks(false);
                      setSelectSpecificTasks(false);
                    }
                  }}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 leading-snug">
                      <span className="block truncate text-base font-semibold">{item.title}</span>
                      <span className="block truncate text-[13px] leading-5 text-gray-500">{item.description}</span>
                    </span>
                  </div>
                </ChoiceCard>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-base font-semibold">Workspace</p>
          <WorkspaceSelect
            workspaces={workspaces}
            value={workspaceId}
            onChange={changeWorkspace}
          />
        </div>

        {needsProject ? (
          <div>
            <p className="mb-2 text-base font-semibold">Project</p>
            <ProjectSelect
              projects={workspaceProjects}
              value={projectId}
              onChange={setProjectId}
            />
          </div>
        ) : null}

        {reportType === "tasks" ? (
          <div>
            <p className="mb-2 text-base font-semibold">Task Scope</p>
            <div className="flex gap-2.5">
              <ChoiceCard
                selected={!customizeTasks}
                className="box-border flex h-[52px] min-h-[52px] flex-1 items-center justify-center rounded-xl"
                onClick={() => {
                  setCustomizeTasks(false);
                  setSelectSpecificTasks(false);
                }}
              >
                <div className="text-center text-[15px] font-semibold">All Tasks</div>
              </ChoiceCard>
              <ChoiceCard
                selected={customizeTasks}
                className="box-border flex h-[52px] min-h-[52px] flex-1 items-center justify-center rounded-xl"
                onClick={() => {
                  setCustomizeTasks(true);
                  setAdvancedOpen(true);
                }}
              >
                <div className="text-center text-[15px] font-semibold">Customize</div>
              </ChoiceCard>
            </div>
          </div>
        ) : null}

        {reportType === "full" ? (
          <div>
            <p className="mb-2 text-base font-semibold">Include</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border border-[var(--mf-border)] px-4 py-3">
              {FULL_INCLUDES.map((item) => (
                <label key={item} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={includes.includes(item)}
                    onChange={(event) => {
                      setIncludes((current) =>
                        event.target.checked
                          ? [...current, item]
                          : current.filter((name) => name !== item)
                      );
                    }}
                  />
                  {item}
                </label>
              ))}
            </div>
          </div>
        ) : null}

        {hasAdvanced ? advancedFilters : null}

        <p className="mt-1 mb-1 pt-1 text-[13px] leading-5 text-gray-500">{summary}</p>
      </div>
    </Modal>
  );
}
