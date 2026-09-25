"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEventHandler,
} from "react";
import Link from "next/link";
import {
  ChevronLeft,
  FileText,
  Image as ImageIcon,
  Maximize2,
  Paperclip,
  Send,
  X,
} from "lucide-react";

import UserAvatar from "@/app/components/ui/UserAvatar";
import { useDirectChat } from "@/app/hooks/useDirectChat";
import { api } from "@/app/lib/api";
import {
  isImageAttachment,
  MAX_DIRECT_MESSAGE_LENGTH,
} from "@/app/lib/direct-message";
import { servedUploadUrl } from "@/app/lib/upload-url";

export type ChatPeer = {
  id: number;
  name: string;
  avatar: string | null;
  online?: boolean;
};

type DirectMessagePaneProps = {
  peer: ChatPeer;
  currentUserId: number;
  onActivity: () => void;
  floating?: boolean;
  onBack?: () => void;
  onClose?: () => void;
  onHeaderPointerDown?: PointerEventHandler<HTMLElement>;
};

function formatMessageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  const sameDay =
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate();
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (sameDay) return time;
  return `${date.toLocaleDateString("en-GB")} ${time}`;
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatLastSeen(value: string | null) {
  if (!value) return "";
  const time = new Date(value).getTime();
  if (Number.isNaN(time)) return "";
  const minutes = Math.max(0, Math.floor((Date.now() - time) / 60_000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function DirectMessagePane({
  peer,
  currentUserId,
  onActivity,
  floating = false,
  onBack,
  onClose,
  onHeaderPointerDown,
}: DirectMessagePaneProps) {
  const {
    messages,
    sending,
    peerTyping,
    error,
    loaded,
    send,
    sendAttachment,
    updateTyping,
  } = useDirectChat(peer.id, currentUserId);
  const [text, setText] = useState("");
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean | null>(peer.online ?? null);
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const loadPresence = async () => {
      const result = await api.user(peer.id);
      if (result.ok && result.data) {
        setOnline(Boolean(result.data.online));
        setLastSeenAt(result.data.last_seen_at ?? null);
      }
    };
    const initial = window.setTimeout(() => void loadPresence(), 0);
    const timer = window.setInterval(() => void loadPresence(), 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [peer.id]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = node.scrollHeight;
  }, [messages, peerTyping]);

  const clearPending = () => {
    setPendingPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    setPendingFile(null);
  };

  const stageFile = (file: File | undefined) => {
    if (!file || sending) return;
    setPendingPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return isImageAttachment({
        type: file.type,
        name: file.name,
      })
        ? URL.createObjectURL(file)
        : null;
    });
    setPendingFile(file);
  };

  useEffect(() => {
    setText("");
    clearPending();
  }, [peer.id]);

  useEffect(() => {
    return () => {
      setPendingPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
    };
  }, []);

  const submit = async () => {
    if (sending) return;
    if (pendingFile) {
      const sent = await sendAttachment(pendingFile, text.trim());
      if (!sent) return;
      clearPending();
      setText("");
      onActivity();
      return;
    }
    const message = text.trim();
    if (!message) return;
    const sent = await send(message);
    if (!sent) return;
    setText("");
    onActivity();
  };

  return (
    <div className="flex h-full min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden bg-white">
      <header
        onPointerDown={onHeaderPointerDown}
        className={`flex h-[72px] shrink-0 items-center gap-3 border-b px-5 ${
          floating
            ? "cursor-pointer touch-none select-none border-slate-200 bg-white"
            : "border-slate-200 bg-white"
        }`}
      >
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
            aria-label="Back to messages"
          >
            <ChevronLeft size={23} />
          </button>
        ) : null}
        <Link href={`/profile/${peer.id}`} aria-label={`View ${peer.name} profile`}>
          <UserAvatar
            profileLink={false}
            userId={peer.id}
            src={peer.avatar}
            name={peer.name}
            className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
          />
        </Link>
        <div className="min-w-0">
          <Link
            href={`/profile/${peer.id}`}
            data-no-translate="true"
            className={`block truncate text-sm font-semibold hover:underline ${
              floating ? "text-slate-900" : "text-slate-900"
            }`}
          >
            {peer.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <span
              className={`h-2 w-2 rounded-full ${
                online === true
                  ? "bg-emerald-500"
                  : online === false
                    ? "bg-slate-300"
                    : "bg-amber-300"
              }`}
            />
            {online === true
              ? "Online"
              : online === false
                ? `Offline${lastSeenAt ? ` · ${formatLastSeen(lastSeenAt)}` : ""}`
                : "Checking status..."}
          </p>
        </div>
        {floating || onClose ? (
          <div className="ml-auto flex items-center gap-1">
            {floating ? (
              <Link
                href="/chat"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-[#5865F2]"
                aria-label="Open messages page"
                title="Open messages"
              >
                <Maximize2 size={18} />
              </Link>
            ) : null}
            {onClose ? (
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100"
                aria-label="Close chat"
              >
                <X size={19} />
              </button>
            ) : null}
          </div>
        ) : null}
      </header>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-6 py-5"
      >
        {!loaded ? (
          <div className="flex h-full items-center justify-center text-sm text-slate-400">
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <UserAvatar
              profileLink={false}
              userId={peer.id}
              src={peer.avatar}
              name={peer.name}
              className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full text-xl font-semibold text-white"
            />
            <p
              data-no-translate="true"
              className="mt-4 text-base font-semibold text-slate-900"
            >
              {peer.name}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Start your conversation with{" "}
              <span data-no-translate="true">{peer.name}</span>.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {messages.map((message, index) => {
              const mine = message.senderUserId === currentUserId;
              const previous = messages[index - 1];
              const gap = previous
                ? new Date(message.createdAt).getTime() -
                  new Date(previous.createdAt).getTime()
                : Number.POSITIVE_INFINITY;
              const showTime = !previous || gap >= 30 * 60_000;
              const grouped =
                !showTime && previous?.senderUserId === message.senderUserId;
              const isLatest = index === messages.length - 1;
              const image = isImageAttachment(message.attachment);
              return (
                <div key={message.id}>
                  {showTime ? (
                    <p className="my-4 text-center text-xs font-medium text-slate-400">
                      {formatMessageTime(message.createdAt)}
                    </p>
                  ) : null}
                  <div
                    className={`flex min-w-0 items-end gap-2 ${
                      mine ? "flex-row-reverse" : ""
                    } ${grouped ? "mt-0" : "mt-2"}`}
                  >
                    {!mine ? (
                      <div className="h-8 w-8 shrink-0">
                        {!grouped ? (
                          <UserAvatar
                            profileLink={false}
                            userId={message.sender.id}
                            src={message.sender.avatar}
                            name={message.sender.name}
                            className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-white"
                          />
                        ) : null}
                      </div>
                    ) : null}
                    <div className={`min-w-0 max-w-[65%] ${mine ? "text-right" : ""}`}>
                      {message.attachment ? (
                        image ? (
                          <a
                            href={servedUploadUrl(message.attachment.url)}
                            target="_blank"
                            rel="noreferrer"
                            className="block min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={servedUploadUrl(message.attachment.url)}
                              alt={message.attachment.name}
                              className="block h-auto max-h-64 w-full max-w-full object-contain"
                            />
                          </a>
                        ) : (
                          <a
                            href={servedUploadUrl(message.attachment.url)}
                            target="_blank"
                            rel="noreferrer"
                            download={message.attachment.name}
                            className={`flex min-w-48 items-center gap-3 rounded-2xl px-3.5 py-3 text-left ${
                              mine
                                ? "bg-[#5865F2] text-white"
                                : "bg-slate-100 text-slate-900"
                            }`}
                          >
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                mine ? "bg-white/15" : "bg-white"
                              }`}
                            >
                              <FileText size={20} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold">
                                <span data-no-translate="true">
                                {message.attachment.name}
                                </span>
                              </span>
                              <span
                                className={`block text-[11px] ${
                                  mine ? "text-indigo-100" : "text-slate-500"
                                }`}
                              >
                                {formatFileSize(message.attachment.size)}
                              </span>
                            </span>
                          </a>
                        )
                      ) : null}
                      {message.message ? (
                        <div
                          data-no-translate="true"
                          className={`inline-block whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-left text-sm leading-5 ${
                            message.attachment ? "mt-1.5" : ""
                          } ${
                            mine
                              ? "bg-[#5865F2] text-white"
                              : "bg-slate-100 text-slate-900"
                          }`}
                        >
                          {message.message}
                        </div>
                      ) : null}
                      {mine && isLatest ? (
                        <p className="mt-1 px-1 text-[11px] text-slate-400">
                          {message.readAt ? "อ่านแล้ว" : "ส่งแล้ว"}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
            {peerTyping ? (
              <div className="mt-2 flex items-end gap-2">
                <div className="h-8 w-8 shrink-0" />
                <div
                  className="flex items-center gap-1 rounded-2xl bg-slate-100 px-3.5 py-3"
                  aria-label={`${peer.name} is typing`}
                >
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="h-1.5 w-1.5 animate-pulse rounded-full bg-slate-400"
                      style={{ animationDelay: `${dot * 150}ms` }}
                    />
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        )}
      </div>

      <form
        className="min-w-0 shrink-0 overflow-hidden px-5 pb-5 pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {error ? (
          <p className="mb-2 text-xs font-medium text-red-500">{error}</p>
        ) : null}
        <input
          ref={imageInputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.gif,image/*"
          className="hidden"
          onChange={(event) => {
            stageFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.zip"
          className="hidden"
          onChange={(event) => {
            stageFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        {pendingFile ? (
          <div className="mb-2 flex min-w-0">
            <div className="relative h-16 w-16 shrink-0">
              {pendingPreview ? (
                <div className="h-16 w-16 overflow-hidden rounded-xl bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={pendingPreview}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                  <FileText size={20} />
                </span>
              )}
              <button
                type="button"
                disabled={sending}
                onClick={clearPending}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-800 text-white shadow-sm transition hover:bg-slate-700 disabled:opacity-50"
                aria-label="Remove attachment"
              >
                <X size={12} />
              </button>
            </div>
          </div>
        ) : null}
        <div className="flex items-end gap-2 rounded-3xl border border-slate-300 bg-white px-3 py-2 focus-within:border-[#5865F2] focus-within:ring-1 focus-within:ring-[#5865F2]">
          <button
            type="button"
            disabled={sending}
            onClick={() => imageInputRef.current?.click()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            aria-label="Send image"
          >
            <ImageIcon size={20} />
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => fileInputRef.current?.click()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            aria-label="Send file"
          >
            <Paperclip size={19} />
          </button>
          <textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              updateTyping(Boolean(event.target.value.trim()));
            }}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                void submit();
              }
            }}
            rows={1}
            maxLength={MAX_DIRECT_MESSAGE_LENGTH}
            disabled={sending}
            placeholder="Message..."
            className="max-h-28 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={sending || (!text.trim() && !pendingFile)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5865F2] text-white transition hover:bg-[#4752C4] disabled:bg-slate-200 disabled:text-slate-400"
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
}
