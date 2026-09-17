"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Link from "next/link";
import { Maximize2, MessageCircle, PenSquare, X } from "lucide-react";
import { usePathname } from "next/navigation";

import DirectMessagePane from "@/app/components/chat/DirectMessagePane";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useAuth } from "@/app/context/AuthContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import {
  api,
  type DirectMessageConversationDto,
} from "@/app/lib/api";
import { formatRelativeTime } from "@/app/lib/time";

export default function FloatingDirectChat() {
  const pathname = usePathname();
  const { user } = useAuth();
  const {
    floatingChatPeer,
    openDirectChat,
    closeDirectChat,
    refreshDirectMessageUnread,
    subscribeDirectMessage,
  } = useRealtime();
  const [showInbox, setShowInbox] = useState(false);
  const [conversations, setConversations] = useState<
    DirectMessageConversationDto[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const startDrag = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target;
    if (
      target instanceof Element &&
      target.closest("button, a, input, textarea, select")
    ) {
      return;
    }
    const panel = panelRef.current;
    if (!panel) return;
    event.preventDefault();

    const rect = panel.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    setPosition({ x: rect.left, y: rect.top });

    const cleanup = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      document.body.style.removeProperty("user-select");
      dragCleanupRef.current = null;
    };
    const move = (moveEvent: PointerEvent) => {
      const nextX = Math.min(
        Math.max(8, moveEvent.clientX - offsetX),
        Math.max(8, window.innerWidth - rect.width - 8)
      );
      setPosition({ x: nextX, y: rect.top });
    };

    dragCleanupRef.current?.();
    dragCleanupRef.current = cleanup;
    document.body.style.userSelect = "none";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", cleanup);
    window.addEventListener("pointercancel", cleanup);
  }, []);

  useEffect(() => {
    return () => dragCleanupRef.current?.();
  }, []);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    const result = await api.directMessageInbox();
    setLoading(false);
    if (result.ok && result.data) {
      setConversations(result.data.conversations);
    }
  }, []);

  useEffect(() => {
    if (!floatingChatPeer) return;
    const timer = window.setTimeout(() => setShowInbox(false), 0);
    return () => window.clearTimeout(timer);
  }, [floatingChatPeer]);

  useEffect(() => {
    if (!showInbox) return;
    const initial = window.setTimeout(() => void loadInbox(), 0);
    const timer = window.setInterval(() => void loadInbox(), 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [loadInbox, showInbox]);

  useEffect(
    () =>
      subscribeDirectMessage(() => {
        if (showInbox) void loadInbox();
      }),
    [loadInbox, showInbox, subscribeDirectMessage]
  );

  if (!user || !floatingChatPeer || pathname.startsWith("/chat")) return null;

  return (
    <div
      ref={panelRef}
      className="fixed bottom-3 right-3 z-50 flex h-[min(560px,calc(100vh-110px))] w-[min(430px,calc(100vw-1.5rem))] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.24)] sm:bottom-5 sm:right-5"
      style={
        position
          ? { left: position.x, top: position.y, right: "auto", bottom: "auto" }
          : undefined
      }
    >
      {showInbox ? (
        <div className="flex min-h-0 flex-1 flex-col bg-white">
          <header
            onPointerDown={startDrag}
            className="flex h-[72px] shrink-0 cursor-pointer touch-none select-none items-center border-b border-slate-200 px-5"
          >
            <h2 className="text-lg font-bold text-slate-900">Messages</h2>
            <div className="ml-auto flex items-center gap-1">
              <Link
                href="/chat"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-[#5865F2]"
                aria-label="Open messages page"
                title="Open messages"
              >
                <Maximize2 size={18} />
              </Link>
              <button
                type="button"
                onClick={closeDirectChat}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100"
                aria-label="Close messages"
              >
                <X size={20} />
              </button>
            </div>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto py-2">
            {loading ? (
              <p className="px-5 py-10 text-center text-sm text-slate-400">
                Loading messages...
              </p>
            ) : conversations.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-50 text-[#5865F2]">
                  <MessageCircle size={24} />
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  No conversations yet
                </p>
              </div>
            ) : (
              conversations.map((conversation) => {
                const latest = conversation.latestMessage;
                const mine = latest.senderUserId === user.userId;
                return (
                  <button
                    key={conversation.peer.id}
                    type="button"
                    onClick={() => {
                      openDirectChat(conversation.peer);
                      setShowInbox(false);
                    }}
                    className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-slate-50"
                  >
                    <div className="relative shrink-0">
                      <UserAvatar
                        profileLink={false}
                        userId={conversation.peer.id}
                        src={conversation.peer.avatar}
                        name={conversation.peer.name}
                        className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
                      />
                      {conversation.peer.online ? (
                        <span
                          className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500"
                          title="Online"
                        />
                      ) : null}
                      {conversation.unreadCount > 0 ? (
                        <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-[#5865F2]" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          data-no-translate="true"
                          className={`truncate text-sm text-slate-900 ${
                            conversation.unreadCount > 0
                              ? "font-bold"
                              : "font-semibold"
                          }`}
                        >
                          {conversation.peer.name}
                        </p>
                        <span className="ml-auto shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTime(latest.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-sm text-slate-500">
                        {mine ? "You: " : ""}
                        <span data-no-translate="true">
                          {latest.message ||
                            (latest.attachment
                              ? `📎 ${latest.attachment.name}`
                              : "")}
                        </span>
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <Link
            href="/chat"
            className="absolute bottom-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-white text-slate-800 shadow-lg ring-1 ring-slate-200 transition hover:text-[#5865F2]"
            aria-label="New message"
          >
            <PenSquare size={21} />
          </Link>
        </div>
      ) : (
        <DirectMessagePane
          key={floatingChatPeer.id}
          peer={floatingChatPeer}
          currentUserId={user.userId}
          floating
          onBack={() => setShowInbox(true)}
          onClose={closeDirectChat}
          onHeaderPointerDown={startDrag}
          onActivity={() => void refreshDirectMessageUnread()}
        />
      )}
    </div>
  );
}
