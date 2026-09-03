"use client";

import { Upload, FileText, X } from "lucide-react";
import { useState } from "react";

export default function AttachmentsCard() {
  const [files, setFiles] = useState<string[]>([
    "ProjectRequirements.pdf",
    "UI Mockup.fig",
  ]);

  function removeFile(name: string) {
    setFiles(files.filter((file) => file !== name));
  }

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">
        Attachments
      </h2>

      {/* Upload Area */}
      <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-10 transition hover:border-blue-500 hover:bg-blue-50">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100">
          <Upload
            size={24}
            className="text-blue-600"
          />
        </div>

        <h3 className="text-lg font-semibold">
          Drag & Drop files here
        </h3>

        <p className="mt-2 text-center text-gray-500">
          Upload documents, slides or images
        </p>

        <button
          type="button"
          onClick={() => {
            const input = document.createElement("input");
            input.type = "file";
            input.multiple = true;
            input.onchange = () => {
              const next = Array.from(input.files ?? []).map((file) => file.name);
              setFiles((current) => [...current, ...next]);
            };
            input.click();
          }}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
        >
          Browse Files
        </button>
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-6 space-y-3">
          {files.map((file) => (
            <div
              key={file}
              className="flex items-center justify-between rounded-2xl border border-gray-200 p-4"
            >
              <div className="flex items-center gap-3">
                <FileText
                  size={20}
                  className="text-blue-600"
                />

                <span className="font-medium">
                  {file}
                </span>
              </div>

              <button
                onClick={() => removeFile(file)}
                className="rounded-lg p-2 transition hover:bg-red-50"
              >
                <X
                  size={18}
                  className="text-red-500"
                />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}