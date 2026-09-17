"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PenSquare, Search, Send, X } from "lucide-react";

import DirectMessagePane, {
  type ChatPeer,
} from "@/app/components/chat/DirectMessagePane";
import UserAvatar from "@/app/components/ui/UserAvatar";
import { useApp } from "@/app/context/AppContext";
import { useAuth } from "@/app/context/AuthContext";
import { useRealtime } from "@/app/context/RealtimeContext";
import {
  api,
  type DirectMessageConversationDto,
} from "@/app/lib/api";
import { formatRelativeTime } from "@/app/lib/time";
import { toUserId } from "@/lib/user-id";

export default function ChatPage() {
  const { user } = useAuth();
  const { directory } = useApp();
  const {
    floatingChatPeer,
    openDirectChat,
    refreshDirectMessageUnread,
    subscribeDirectMessage,
  } = useRealtime();
  const [conversations, setConversations] = useState<
    DirectMessageConversationDto[]
  >([]);
  const [selectedPeer, setSelectedPeer] = useState<ChatPeer | null>(
    floatingChatPeer
  );
  const [query, setQuery] = useState("");
  const [composeOpen, setComposeOpen] = useState(false);
  const [composeQuery, setComposeQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const result = await api.directMessageInbox();
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.message || "Unable to load chats.");
      return;
    }
    setError("");
    setConversations(result.data.conversations);
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => {
      void load();
    }, 0);
    const timer = window.setInterval(() => {
      void load();
    }, 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  useEffect(
    () =>
      subscribeDirectMessage(() => {
        void load();
        void refreshDirectMessageUnread();
      }),
    [load, refreshDirectMessageUnread, subscribeDirectMessage]
  );

  const filteredConversations = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return conversations;
    return conversations.filter((conversation) =>
      `${conversation.peer.name} ${conversation.latestMessage.message}`
        .toLowerCase()
        .includes(normalized)
    );
  }, [conversations, query]);

  const composeMembers = useMemo(() => {
    const normalized = composeQuery.trim().toLowerCase();
    return directory
      .map((member) => ({
        id: toUserId(member.userId ?? member.id),
        name: member.name,
        email: member.email,
        avatar: member.profileImage ?? null,
      }))
      .filter(
        (member): member is {
          id: number;
          name: string;
          email: string;
          avatar: string | null;
        } => Boolean(member.id) && member.id !== user?.userId
      )
      .filter(
        (member) =>
          !normalized ||
          `${member.name} ${member.email}`.toLowerCase().includes(normalized)
      );
  }, [composeQuery, directory, user?.userId]);

  const selectPeer = (peer: ChatPeer) => {
    setSelectedPeer(peer);
    openDirectChat(peer);
    setConversations((current) =>
      current.map((conversation) =>
        conversation.peer.id === peer.id
          ? { ...conversation, unreadCount: 0 }
          : conversation
      )
    );
    setComposeOpen(false);
    setComposeQuery("");
  };

  return (
    <div className="h-full min-h-0 w-full overflow-hidden bg-white">
      <div className="grid h-full grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
        <aside
          className={`min-h-0 flex-col border-r border-slate-200 bg-white ${
            selectedPeer ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="flex h-[72px] shrink-0 items-center border-b border-slate-200 px-5">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold text-slate-900">Chat</h1>
              <p className="text-xs text-slate-500">Your direct messages</p>
            </div>
            <button
              type="button"
              onClick={() => setComposeOpen(true)}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full text-slate-700 transition hover:bg-slate-100"
              aria-label="New message"
            >
              <PenSquare size={20} />
            </button>
          </div>

          <div className="shrink-0 px-4 pb-3 pt-4">
            <div className="relative">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search"
                className="h-10 w-full rounded-xl bg-slate-100 pl-10 pr-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-[#5865F2]/20"
              />
            </div>
          </div>

          <div className="px-5 pb-2 pt-1">
            <p className="text-sm font-bold text-slate-900">Messages</p>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto pb-3">
            {loading ? (
              <p className="px-5 py-8 text-center text-sm text-slate-400">
                Loading chats...
              </p>
            ) : error ? (
              <p className="px-5 py-8 text-center text-sm text-red-500">
                {error}
              </p>
            ) : filteredConversations.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm leading-6 text-slate-400">
                {query ? "No chats found." : "No conversations yet."}
              </p>
            ) : (
              filteredConversations.map((conversation) => {
                const latest = conversation.latestMessage;
                const mine = latest.senderUserId === user?.userId;
                const unread = conversation.unreadCount > 0;
                const selected =
                  selectedPeer?.id === conversation.peer.id;
                return (
                  <button
                    key={conversation.peer.id}
                    type="button"
                    onClick={() => selectPeer(conversation.peer)}
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${
                      selected
                        ? "bg-indigo-50"
                        : "hover:bg-slate-50"
                    }`}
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
                      {unread ? (
                        <span className="absolute right-0 top-0 h-3 w-3 rounded-full border-2 border-white bg-[#5865F2]" />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          data-no-translate="true"
                          className={`truncate text-sm text-slate-900 ${
                            unread ? "font-bold" : "font-semibold"
                          }`}
                        >
                          {conversation.peer.name}
                        </p>
                        <span className="ml-auto shrink-0 text-[11px] text-slate-400">
                          {formatRelativeTime(latest.createdAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <p
                          className={`truncate text-xs ${
                            unread
                              ? "font-semibold text-slate-700"
                              : "text-slate-500"
                          }`}
                        >
                          {mine ? "You: " : ""}
                          <span data-no-translate="true">
                            {latest.message ||
                              (latest.attachment
                                ? `📎 ${latest.attachment.name}`
                                : "")}
                          </span>
                        </p>
                        {unread ? (
                          <span className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#5865F2] px-1 text-[10px] font-bold text-white">
                            {conversation.unreadCount > 99
                              ? "99+"
                              : conversation.unreadCount}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <main
          className={`min-h-0 min-w-0 bg-white ${
            selectedPeer ? "flex" : "hidden lg:flex"
          }`}
        >
          {selectedPeer && user ? (
            <DirectMessagePane
              key={selectedPeer.id}
              peer={selectedPeer}
              currentUserId={user.userId}
              onBack={() => setSelectedPeer(null)}
              onActivity={() => void load()}
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-8 text-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-slate-900">
                <Send size={43} strokeWidth={1.5} className="text-slate-900" />
              </div>
              <h2 className="mt-5 text-xl font-semibold text-slate-900">
                Your messages
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Send private messages to your workspace members.
              </p>
              <button
                type="button"
                onClick={() => setComposeOpen(true)}
                className="mt-5 min-h-11 rounded-xl bg-[#5865F2] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4752C4]"
              >
                Send message
              </button>
            </div>
          )}
        </main>
      </div>

      {composeOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="New message"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setComposeOpen(false);
          }}
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                New message
              </h2>
              <button
                type="button"
                onClick={() => setComposeOpen(false)}
                className="ml-auto flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="border-b border-slate-200 px-4 py-3">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  autoFocus
                  value={composeQuery}
                  onChange={(event) => setComposeQuery(event.target.value)}
                  placeholder="Search members"
                  className="h-10 w-full rounded-xl bg-slate-100 pl-10 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#5865F2]/20"
                />
              </div>
            </div>
            <div className="max-h-80 overflow-y-auto py-2">
              {composeMembers.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-slate-500">
                  No members found.
                </p>
              ) : (
                composeMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() =>
                      selectPeer({
                        id: member.id,
                        name: member.name,
                        avatar: member.avatar,
                      })
                    }
                    className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50"
                  >
                    <UserAvatar
                      profileLink={false}
                      userId={member.id}
                      src={member.avatar}
                      name={member.name}
                      email={member.email}
                      className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full text-sm font-semibold text-white"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        <span data-no-translate="true">
                        {member.name}
                        </span>
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {member.email}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
