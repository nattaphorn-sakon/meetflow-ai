"use client";

import { useEffect, useMemo } from "react";
import { MessageCircle } from "lucide-react";

import { useRealtime } from "@/app/context/RealtimeContext";
import type { ProfileDto } from "@/app/lib/api";

type ProfileChatProps = {
  peer: ProfileDto;
};

export default function ProfileChat({ peer }: ProfileChatProps) {
  const { openDirectChat } = useRealtime();
  const chatPeer = useMemo(
    () => ({
      id: peer.user_id,
      name: peer.full_name,
      avatar: peer.profile_image,
      online: Boolean(peer.online),
    }),
    [
      peer.full_name,
      peer.online,
      peer.profile_image,
      peer.user_id,
    ]
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("chat") !== "1") return;
    const timer = window.setTimeout(() => openDirectChat(chatPeer), 0);
    return () => window.clearTimeout(timer);
  }, [chatPeer, openDirectChat]);

  return (
    <button
      type="button"
      onClick={() => openDirectChat(chatPeer)}
      className="mt-5 inline-flex h-10 w-fit items-center gap-2 rounded-xl bg-[#5865F2] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4752C4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] focus-visible:ring-offset-2"
    >
      <MessageCircle size={17} fill="currentColor" />
      Message
    </button>
  );
}
