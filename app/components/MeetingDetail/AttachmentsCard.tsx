"use client";

import { useEffect, useState } from "react";
import { Paperclip, FileText } from "lucide-react";
import type { Meeting } from "@/app/types";
import { api, type AttachmentDto } from "@/app/lib/api";

type AttachmentsCardProps = {
  meeting: Meeting;
};

function formatFileSize(bytes: number | null) {
  if (bytes == null) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AttachmentsCard({ meeting }: AttachmentsCardProps) {
  const [attachments, setAttachments] = useState<AttachmentDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void api.attachments("meeting", meeting.id).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data) {
        setAttachments(result.data);
        setError(null);
      } else {
        setError(result.message || "Unable to load attachments.");
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [meeting.id]);

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
        <Paperclip size={22} />
        Attachments
      </h2>

      <div className="space-y-4">
        {loading ? (
          <p className="text-sm text-gray-500">Loading attachments...</p>
        ) : error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : attachments.length === 0 ? (
          <p className="text-sm text-gray-500">No attachments.</p>
        ) : (
          attachments.map((attachment) => (
            <div
              key={attachment.attachment_id}
              className="flex items-center justify-between rounded-2xl border border-gray-200 p-4"
            >

          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
              <FileText className="text-blue-600" />
            </div>

            <div>

              <p className="font-medium">
                {attachment.file_name}
              </p>

              {attachment.file_size != null ? (
                <p className="text-sm text-gray-500">
                  {formatFileSize(attachment.file_size)}
                </p>
              ) : null}

            </div>

          </div>

              {attachment.file_url ? (
                <a
                  href={attachment.file_url}
                  download={attachment.file_name}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50"
                >
                  Download
                </a>
              ) : null}

            </div>
          ))
        )}
      </div>

    </div>
  );
}