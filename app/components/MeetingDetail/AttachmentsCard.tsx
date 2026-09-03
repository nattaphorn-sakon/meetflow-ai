"use client";

import { Paperclip, FileText } from "lucide-react";

export default function AttachmentsCard() {
  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">

      <h2 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
        <Paperclip size={22} />
        Attachments
      </h2>

      <div className="space-y-4">

        <div className="flex items-center justify-between rounded-2xl border border-gray-200 p-4">

          <div className="flex items-center gap-4">

            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
              <FileText className="text-blue-600" />
            </div>

            <div>

              <p className="font-medium">
                agenda.pdf
              </p>

              <p className="text-sm text-gray-500">
                2.4 MB
              </p>

            </div>

          </div>

          <button
            type="button"
            onClick={() => {
              const blob = new Blob(["MeetFlow attachment: agenda.pdf"], {
                type: "text/plain",
              });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = "agenda.pdf";
              link.click();
              URL.revokeObjectURL(url);
            }}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm hover:bg-gray-50"
          >
            Download
          </button>

        </div>

      </div>

    </div>
  );
}