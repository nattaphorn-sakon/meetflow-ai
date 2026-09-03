"use client";

import Modal from "./Modal";

type ConfirmDialogProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  confirmTone?: "danger" | "primary";
  closeOnConfirm?: boolean;
};

export default function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  confirmTone = "danger",
  closeOnConfirm = true,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-sm">
      <p className="whitespace-pre-line text-sm text-slate-600">{message}</p>
      <div className="mt-6 flex items-center gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex-1 rounded-full border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            if (closeOnConfirm) onClose();
          }}
          className={`flex-1 rounded-full py-2.5 text-sm font-semibold text-white transition ${
            confirmTone === "primary"
              ? "bg-blue-600 hover:bg-blue-700"
              : "bg-red-600 hover:bg-red-700"
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
