"use client";

import { useEffect, useRef, useState } from "react";
import { FileText, Paperclip, Trash2 } from "lucide-react";

import { useToast } from "@/app/components/ui/Toast";
import { api, type AttachmentDto } from "@/app/lib/api";
import { servedUploadUrl } from "@/app/lib/upload-url";

function formatFileSize(bytes: number | null) {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type TaskAttachmentsProps = {
  taskId: number;
  canEdit: boolean;
  currentUserId?: number;
};

export default function TaskAttachments({
  taskId,
  canEdit,
  currentUserId,
}: TaskAttachmentsProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<AttachmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void api.attachments("task", taskId).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) {
        setAttachments(result.data);
        setError(null);
      } else {
        setAttachments([]);
        setError(result.message || "Unable to load attachments.");
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [taskId]);

  async function handleUpload(file: File) {
    if (!canEdit || uploading) return;
    setUploading(true);
    const result = await api.uploadAttachment("task", taskId, file);
    setUploading(false);
    if (!result.ok || !result.data) {
      showToast(result.message || "Unable to upload file.", "error");
      return;
    }
    setAttachments((current) => [result.data!, ...current]);
    showToast("File uploaded");
  }

  async function handleDelete(attachmentId: number) {
    const result = await api.deleteAttachment(attachmentId);
    if (!result.ok) {
      showToast(result.message || "Unable to delete file.", "error");
      return;
    }
    setAttachments((current) =>
      current.filter((item) => item.attachment_id !== attachmentId)
    );
    showToast("File deleted");
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
          <Paperclip size={16} className="text-slate-400" />
          <span>Attachments</span>
        </div>
        <span className="text-sm text-slate-400">
          {loading ? "..." : `${attachments.length} file${attachments.length === 1 ? "" : "s"}`}
        </span>
      </div>

      {canEdit ? (
        <>
          <input
            ref={fileRef}
            type="file"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void handleUpload(file);
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="rounded-full border border-slate-200 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Uploading..." : "Upload file"}
          </button>
        </>
      ) : null}

      {loading ? (
        <p className="text-sm text-slate-400">Loading attachments...</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : attachments.length === 0 ? (
        <p className="text-sm text-slate-400">No attachments.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {attachments.map((attachment) => {
            const href = attachment.file_url
              ? servedUploadUrl(attachment.file_url)
              : null;
            const canRemove = currentUserId === attachment.uploaded_by;
            return (
              <div
                key={attachment.attachment_id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50">
                    <FileText size={18} className="text-blue-600" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-700">
                      {attachment.file_name}
                    </p>
                    {attachment.file_size != null ? (
                      <p className="text-xs text-slate-400">
                        {formatFileSize(attachment.file_size)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {href ? (
                    <a
                      href={href}
                      download={attachment.file_name}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Download
                    </a>
                  ) : null}
                  {canRemove ? (
                    <button
                      type="button"
                      aria-label={`Delete ${attachment.file_name}`}
                      onClick={() => void handleDelete(attachment.attachment_id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
