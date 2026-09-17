"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  panelClassName?: string;
  compact?: boolean;
};

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = "max-w-md",
  headerExtra,
  footer,
  panelClassName,
  compact = false,
}: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const chrome = Boolean(headerExtra || footer);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-sm sm:items-center ${compact ? "" : "p-0 sm:p-4"}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      {chrome ? (
        <div
          className={`flex max-h-[92vh] w-full flex-col overflow-hidden bg-[var(--mf-card)] text-[var(--mf-text)] shadow-2xl sm:max-h-[90vh] ${
            panelClassName ??
            `w-full ${maxWidth} rounded-t-3xl sm:rounded-3xl`
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className={`shrink-0 ${compact ? "px-7 pb-4 pt-6" : "px-6 pb-3 pt-6"}`}>
            <div className="flex items-center justify-between">
              <h2 className={`${compact ? "text-2xl" : "text-xl"} font-bold text-[var(--mf-text)]`}>{title}</h2>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            {headerExtra}
          </div>
          <div
            className={`min-h-0 flex-1 overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:rgba(15,23,42,0.22)_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-400/30 ${
              compact ? "px-7 pb-5 pt-2" : "px-6 py-2"
            }`}
          >
            {children}
          </div>
          {footer ? (
            <div
              className={`shrink-0 ${
                compact
                  ? "border-t border-[var(--mf-border)] px-7 pb-6 pt-4"
                  : "px-6 py-4"
              }`}
            >
              {footer}
            </div>
          ) : null}
        </div>
      ) : (
        <div
          className={`max-h-[92vh] w-full overflow-y-auto ${maxWidth} rounded-t-3xl bg-[var(--mf-card)] p-4 text-[var(--mf-text)] shadow-2xl sm:max-h-[90vh] sm:rounded-3xl sm:p-6`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between pb-4">
            <h2 className="text-xl font-bold text-[var(--mf-text)]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <X size={20} />
            </button>
          </div>
          {children}
        </div>
      )}
    </div>
  );
}
