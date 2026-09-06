"use client";

import { Upload, FileText, X } from "lucide-react";
import { useRef, useState } from "react";

type AttachmentsCardProps = {
  files: File[];
  onChange: (files: File[]) => void;
};

function fileKey(file: File) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const ALLOWED_FILE = /\.(pdf|docx?|pptx?|xlsx?|txt|csv|jpe?g|png|webp|gif|fig)$/i;

export default function AttachmentsCard({
  files,
  onChange,
}: AttachmentsCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  function addFiles(incoming: FileList | File[]) {
    const selected = Array.from(incoming);
    const invalidType = selected.find((file) => !ALLOWED_FILE.test(file.name));
    if (invalidType) {
      setFileError(`${invalidType.name} is not a supported file type.`);
      return;
    }
    const oversized = selected.find((file) => file.size > MAX_FILE_BYTES);
    if (oversized) {
      setFileError(`${oversized.name} is larger than 20 MB.`);
      return;
    }
    setFileError(null);
    const byKey = new Map(files.map((file) => [fileKey(file), file]));
    for (const file of selected) {
      byKey.set(fileKey(file), file);
    }
    onChange([...byKey.values()]);
  }

  function removeFile(fileToRemove: File) {
    const key = fileKey(fileToRemove);
    onChange(files.filter((file) => fileKey(file) !== key));
  }

  return (
    <div className="rounded-3xl border border-gray-200 bg-white p-6">
      <h2 className="mb-6 text-2xl font-semibold">
        Attachments
      </h2>

      {/* Upload Area */}
      <div
        onDragEnter={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 transition ${
          dragging
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 bg-gray-50 hover:border-blue-500 hover:bg-blue-50"
        }`}
      >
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
          onClick={() => inputRef.current?.click()}
          className="mt-6 rounded-xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700"
        >
          Browse Files
        </button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.jpg,.jpeg,.png,.webp,.gif,.fig"
          className="hidden"
          onChange={(event) => {
            if (event.target.files) addFiles(event.target.files);
            event.target.value = "";
          }}
        />
        {fileError ? (
          <p className="mt-3 text-sm font-medium text-red-600">{fileError}</p>
        ) : null}
      </div>

      {/* File List */}
      {files.length > 0 && (
        <div className="mt-6 space-y-3">
          {files.map((file) => (
            <div
              key={fileKey(file)}
              className="flex items-center justify-between rounded-2xl border border-gray-200 p-4"
            >
              <div className="flex items-center gap-3">
                <FileText
                  size={20}
                  className="text-blue-600"
                />

                <div>
                  <p className="break-all font-medium">{file.name}</p>
                  <p className="text-sm text-gray-500">{formatFileSize(file.size)}</p>
                </div>
              </div>

              <button
                type="button"
                aria-label={`Remove ${file.name}`}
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