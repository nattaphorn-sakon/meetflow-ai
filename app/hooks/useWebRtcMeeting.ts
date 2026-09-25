"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

import { apiRequest } from "@/app/lib/api-client";
import type { MeetingChatMessageDto } from "@/app/lib/api";

export type RemoteCallPeer = {
  socketId: string;
  userId: number;
  fullName: string;
  email?: string;
  profileImage: string | null;
  stream: MediaStream | null;
  cameraOn: boolean;
  micOn: boolean;
  screenSharing: boolean;
};

type SignalPeer = {
  socketId: string;
  id?: string | number;
  userId?: number | string;
  name?: string;
  fullName?: string;
  email?: string;
  profileImage?: string | null;
  cameraOn?: boolean;
  micOn?: boolean;
  screenSharing?: boolean;
};

function signalingUrl() {
  const configured = process.env.NEXT_PUBLIC_SIGNALING_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  return "http://127.0.0.1:3002";
}

function asUserIdString(value: unknown): string {
  if (value == null || value === "") return "";
  const text = String(value).trim();
  if (!text || text === "0" || text === "NaN" || text === "undefined") return "";
  return text;
}

function asUserIdNumber(value: unknown): number {
  const id = Number(asUserIdString(value));
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function remoteDisplayName(peer: Partial<SignalPeer>, fallback?: string): string {
  const name = String(peer.fullName || peer.name || fallback || "").trim();
  return name || "Participant";
}

function remoteUserKey(peer: Partial<SignalPeer>): string {
  return asUserIdString(peer.userId) || asUserIdString(peer.id);
}

function isSelfPeer(
  peer: Pick<SignalPeer, "socketId" | "userId" | "id">,
  localSocketId?: string,
  localUserId?: number | string
) {
  const socket = String(peer.socketId || "");
  const localSocket = String(localSocketId || "");
  if (socket && localSocket && socket === localSocket) return true;
  const remoteId = remoteUserKey(peer);
  const localId = asUserIdString(localUserId);
  return Boolean(remoteId && localId && remoteId === localId);
}

function normalizeSignalPeer(peer: SignalPeer, fallbackSocketId?: string): SignalPeer | null {
  const socketId = peerSocketKey(peer.socketId || fallbackSocketId);
  const userId = asUserIdNumber(peer.userId ?? peer.id);
  if (!socketId) return null;
  return {
    socketId,
    userId,
    fullName: remoteDisplayName(peer),
    email: peer.email || "",
    profileImage: peer.profileImage ?? null,
    cameraOn: peer.cameraOn,
    micOn: peer.micOn,
    screenSharing: peer.screenSharing,
  };
}

function peerSocketKey(socketId: string | undefined | null) {
  return String(socketId || "");
}

function findSenderByKind(pc: RTCPeerConnection, kind: "audio" | "video") {
  const withTrack = pc.getSenders().find((sender) => sender.track?.kind === kind);
  if (withTrack) return withTrack;
  const transceiver = pc.getTransceivers().find((item) => {
    return item.sender.track?.kind === kind || item.receiver.track?.kind === kind;
  });
  return transceiver?.sender;
}

/** Only one side may offer: higher userId, then higher socketId. */
function shouldCreateOffer(
  localUserId: number | string | undefined,
  localSocketId: string | undefined,
  remoteUserId: number | string | undefined,
  remoteSocketId: string
) {
  const localUser = asUserIdNumber(localUserId);
  const remoteUser = asUserIdNumber(remoteUserId);
  if (localUser && remoteUser && localUser !== remoteUser) {
    return localUser > remoteUser;
  }
  return String(localSocketId || "") > String(remoteSocketId || "");
}

function logPeerConnection(label: string, pc: RTCPeerConnection) {
  console.log("[PEER CONNECTION]", {
    label,
    connectionState: pc.connectionState,
    iceConnectionState: pc.iceConnectionState,
    signalingState: pc.signalingState,
    senders: pc.getSenders().map((sender) => ({
      kind: sender.track?.kind ?? null,
      enabled: sender.track?.enabled ?? null,
    })),
    receivers: pc.getReceivers().map((receiver) => ({
      kind: receiver.track?.kind ?? null,
      enabled: receiver.track?.enabled ?? null,
    })),
  });
}

export function useWebRtcMeeting(
  meetingId: number | string | null,
  localStream: MediaStream | null,
  mediaState?: { cameraOn: boolean; micOn: boolean; screenSharing?: boolean },
  localUser?: { userId?: number; name?: string; email?: string }
) {
  const [remotes, setRemotes] = useState<RemoteCallPeer[]>([]);
  const [callError, setCallError] = useState<string | null>(null);
  const [signalReady, setSignalReady] = useState(false);
  const meetingEventHandlersRef = useRef(
    new Map<string, Set<(payload: unknown) => void>>()
  );
  const socketRef = useRef<Socket | null>(null);
  const peersRef = useRef(new Map<string, RTCPeerConnection>());
  const streamRef = useRef<MediaStream | null>(localStream);
  const iceServersRef = useRef<RTCIceServer[]>([]);
  const makingOfferRef = useRef(new Map<string, boolean>());
  const mediaStateRef = useRef({
    cameraOn: false,
    micOn: false,
    screenSharing: false,
  });
  const pendingPeersRef = useRef<SignalPeer[]>([]);
  const rosterPollRef = useRef<number | null>(null);

  const localUserIdRef = useRef<number | undefined>(localUser?.userId);
  localUserIdRef.current = localUser?.userId;
  const iceQueueRef = useRef(new Map<string, RTCIceCandidateInit[]>());
  const remotesRef = useRef<RemoteCallPeer[]>([]);
  remotesRef.current = remotes;

  streamRef.current = localStream;
  mediaStateRef.current = {
    cameraOn: mediaState?.cameraOn === true,
    micOn: mediaState?.micOn === true,
    screenSharing: mediaState?.screenSharing === true,
  };

  const removePeer = useCallback((socketId: string) => {
    const key = peerSocketKey(socketId);
    const pc = peersRef.current.get(key);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      peersRef.current.delete(key);
    }
    makingOfferRef.current.delete(key);
    iceQueueRef.current.delete(key);
    setRemotes((current) => current.filter((peer) => peer.socketId !== key));
  }, []);

  const attachLocalTracks = useCallback(async (pc: RTCPeerConnection) => {
    const stream = streamRef.current;
    let needsNegotiation = false;
    const cameraOn = mediaStateRef.current.cameraOn;
    const micOn = mediaStateRef.current.micOn;

    if (stream) {
      for (const track of stream.getTracks()) {
        if (track.kind === "video") track.enabled = cameraOn;
        if (track.kind === "audio") track.enabled = micOn;
        const existing = findSenderByKind(pc, track.kind as "audio" | "video");
        if (existing) {
          const nextTrack =
            track.readyState === "live" &&
            ((track.kind === "video" && cameraOn) || (track.kind === "audio" && micOn))
              ? track
              : null;
          if (existing.track !== nextTrack) {
            await existing.replaceTrack(nextTrack);
            needsNegotiation = true;
          }
        } else if (
          track.readyState === "live" &&
          ((track.kind === "video" && cameraOn) || (track.kind === "audio" && micOn))
        ) {
          pc.addTrack(track, stream);
          needsNegotiation = true;
        }
      }
    }

    const videoSender = findSenderByKind(pc, "video");
    const audioSender = findSenderByKind(pc, "audio");
    if (!cameraOn && videoSender?.track) {
      await videoSender.replaceTrack(null);
      needsNegotiation = true;
    }
    if (!micOn && audioSender?.track) {
      await audioSender.replaceTrack(null);
      needsNegotiation = true;
    }

    return needsNegotiation;
  }, []);

  const negotiate = useCallback(async (pc: RTCPeerConnection, socketId: string) => {
    if (pc.signalingState !== "stable") return;
    if (makingOfferRef.current.get(socketId)) return;
    try {
      makingOfferRef.current.set(socketId, true);
      const offer = await pc.createOffer();
      if (pc.signalingState !== "stable") return;
      await pc.setLocalDescription(offer);
      const remote = remotesRef.current.find((item) => item.socketId === socketId);
      console.log("[CREATE OFFER]", {
        localUserId: localUserIdRef.current,
        remoteUserId: remote?.userId,
        remoteSocketId: socketId,
      });
      socketRef.current?.emit("offer", {
        to: socketId,
        sdp: pc.localDescription,
      });
      console.log("[OFFER SENT]", {
        from: socketRef.current?.id,
        to: socketId,
        meetingId: String(meetingId ?? ""),
      });
    } catch {
      setCallError("Could not start the call offer.");
    } finally {
      makingOfferRef.current.set(socketId, false);
    }
    logPeerConnection(`negotiate:${socketId}`, pc);
  }, []);

  const pushLocalMediaToPeers = useCallback(async () => {
    const stream = streamRef.current;
    const videoTrack =
      stream?.getVideoTracks().find((track) => track.readyState === "live") ?? null;
    if (mediaStateRef.current.cameraOn) {
      console.log("[VIDEO ENABLED]", {
        videoTrackId: videoTrack?.id,
        enabled: videoTrack?.enabled,
        readyState: videoTrack?.readyState,
      });
    }
    for (const [socketId, pc] of peersRef.current.entries()) {
      const needsNegotiation = await attachLocalTracks(pc);
      if (mediaStateRef.current.cameraOn) {
        console.log(
          "[SENDERS AFTER CAMERA ON]",
          pc.getSenders().map((sender) => ({
            kind: sender.track?.kind,
            trackId: sender.track?.id,
            enabled: sender.track?.enabled,
            readyState: sender.track?.readyState,
          }))
        );
      }
      if (needsNegotiation) {
        const remote = remotesRef.current.find((item) => item.socketId === socketId);
        console.log("[NEGOTIATION NEEDED]", {
          localUserId: localUserIdRef.current,
          remoteUserId: remote?.userId,
        });
        await negotiate(pc, socketId);
      }
    }
  }, [attachLocalTracks, negotiate]);

  const flushIce = useCallback(async (socketId: string, pc: RTCPeerConnection) => {
    const queued = iceQueueRef.current.get(socketId) ?? [];
    iceQueueRef.current.set(socketId, []);
    for (const candidate of queued) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // ignore
      }
    }
  }, []);

  const upsertRemote = useCallback((peer: SignalPeer) => {
    const normalized = normalizeSignalPeer(peer);
    if (!normalized) return;
    if (isSelfPeer(normalized, socketRef.current?.id, localUserIdRef.current)) {
      return;
    }
    const socketKey = peerSocketKey(normalized.socketId);
    console.log("[REMOTE USER RECEIVED]", {
      id: String(normalized.userId || remoteUserKey(normalized)),
      name: normalized.fullName,
      email: normalized.email,
      socketId: socketKey,
    });
    setRemotes((current) => {
      const withoutSelf = current.filter(
        (item) => !isSelfPeer(item, socketRef.current?.id, localUserIdRef.current)
      );
      const incomingUserId = asUserIdNumber(normalized.userId);
      const index = withoutSelf.findIndex((item) => {
        if (incomingUserId > 0 && asUserIdNumber(item.userId) === incomingUserId) return true;
        return item.socketId === socketKey;
      });
      const previous = index >= 0 ? withoutSelf[index] : undefined;
      const next: RemoteCallPeer = {
        socketId: socketKey || previous?.socketId || "",
        userId: incomingUserId || previous?.userId || 0,
        fullName: remoteDisplayName(normalized, previous?.fullName),
        email: normalized.email || previous?.email || "",
        profileImage: normalized.profileImage ?? previous?.profileImage ?? null,
        stream: previous?.stream ?? null,
        cameraOn:
          typeof normalized.cameraOn === "boolean"
            ? normalized.cameraOn
            : previous?.cameraOn === true,
        micOn:
          typeof normalized.micOn === "boolean" ? normalized.micOn : previous?.micOn === true,
        screenSharing:
          typeof normalized.screenSharing === "boolean"
            ? normalized.screenSharing
            : previous?.screenSharing === true,
      };
      if (isSelfPeer(next, socketRef.current?.id, localUserIdRef.current)) {
        return withoutSelf;
      }
      if (index >= 0) {
        const updated = withoutSelf.map((item, i) =>
          i === index ? { ...item, ...next, stream: item.stream } : item
        );
        return updated;
      }
      return [...withoutSelf, next];
    });
  }, []);

  const createPeer = useCallback(
    (peer: SignalPeer, role: "offer" | "answer" | "auto" = "auto") => {
      const normalized = normalizeSignalPeer(peer);
      if (!normalized) return undefined;
      peer = normalized;
      const remoteSocketId = peerSocketKey(peer.socketId);
      if (!remoteSocketId) return undefined;
      if (isSelfPeer(peer, socketRef.current?.id, localUserIdRef.current)) {
        return undefined;
      }

      const initiator =
        role === "offer"
          ? true
          : role === "answer"
            ? false
            : shouldCreateOffer(
                localUserIdRef.current,
                socketRef.current?.id,
                peer.userId,
                remoteSocketId
              );

      console.log("[CREATE REMOTE PEER]", {
        localUserId: localUserIdRef.current,
        remoteUserId: peer.userId,
        remoteSocketId,
        initiator,
      });
      upsertRemote({ ...peer, socketId: remoteSocketId });

      const existing = peersRef.current.get(remoteSocketId);
      if (existing) {
        void attachLocalTracks(existing);
        if (
          role !== "answer" &&
          initiator &&
          existing.signalingState === "stable" &&
          !existing.currentRemoteDescription
        ) {
          void negotiate(existing, remoteSocketId);
        }
        return existing;
      }
      const existingForUser = remotesRef.current.find(
        (item) =>
          asUserIdString(peer.userId ?? peer.id) &&
          asUserIdString(item.userId) === asUserIdString(peer.userId ?? peer.id) &&
          item.socketId !== remoteSocketId
      );
      if (existingForUser) {
        removePeer(existingForUser.socketId);
      }

      const pc = new RTCPeerConnection({
        iceServers: iceServersRef.current.length
          ? iceServersRef.current
          : [{ urls: "stun:stun.l.google.com:19302" }],
      });
      peersRef.current.set(remoteSocketId, pc);
      console.log("[CREATE PEER]", {
        localUserId: localUserIdRef.current,
        remoteUserId: peer.userId,
        remoteSocketId,
        initiator,
        meetingId: String(meetingId ?? ""),
      });

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        socketRef.current?.emit("ice-candidate", {
          to: remoteSocketId,
          candidate: event.candidate,
        });
        console.log("[ICE SEND]", {
          from: socketRef.current?.id,
          to: remoteSocketId,
        });
        console.log("[ICE SENT]", {
          from: socketRef.current?.id,
          to: remoteSocketId,
        });
      };

      pc.ontrack = (event) => {
        console.log("[LEFT ONTRACK]", {
          remoteUserId: peer.userId,
          kind: event.track.kind,
          trackId: event.track.id,
          streamId: event.streams[0]?.id,
        });
        console.log("[ONTRACK]", {
          localUserId: localUserIdRef.current,
          remoteUserId: peer.userId,
          kind: event.track.kind,
          trackId: event.track.id,
          streamId: event.streams[0]?.id,
        });
        console.log("[REMOTE TRACK]", {
          remoteUserId: peer.userId,
          kind: event.track.kind,
          trackId: event.track.id,
          streams: event.streams.length,
        });
        console.log("[REMOTE TRACK RECEIVED]", {
          localUserId: localUserIdRef.current,
          remoteUserId: peer.userId,
          kind: event.track.kind,
          trackId: event.track.id,
          readyState: event.track.readyState,
        });
        const applyRemote = () => {
          setRemotes((current) => {
            const index = current.findIndex((item) => item.socketId === remoteSocketId);
            const previousTracks = index >= 0 ? current[index].stream?.getTracks() ?? [] : [];
            const tracks = [
              ...previousTracks.filter((track) => track.kind !== event.track.kind),
              event.track,
            ];
            const next: RemoteCallPeer = {
              socketId: remoteSocketId,
              userId:
                asUserIdNumber(peer.userId ?? peer.id) ||
                (index >= 0 ? current[index].userId : 0),
              fullName: remoteDisplayName(peer, index >= 0 ? current[index].fullName : undefined),
              email: peer.email || (index >= 0 ? current[index].email : "") || "",
              profileImage: peer.profileImage ?? (index >= 0 ? current[index].profileImage : null),
              stream: new MediaStream(tracks),
              cameraOn:
                event.track.kind === "video"
                  ? event.track.readyState === "live" && !event.track.muted
                  : index >= 0
                    ? current[index].cameraOn
                    : false,
              micOn: index >= 0 ? current[index].micOn : false,
              screenSharing:
                peer.screenSharing ??
                (index >= 0 ? current[index].screenSharing : false),
            };
            if (index < 0) return [...current, next];
            const copy = [...current];
            copy[index] = { ...current[index], ...next };
            return copy;
          });
        };
        event.track.onmute = () => applyRemote();
        event.track.onunmute = () => applyRemote();
        event.track.onended = () => applyRemote();
        applyRemote();
      };

      pc.onconnectionstatechange = () => {
        logPeerConnection(`state:${remoteSocketId}`, pc);
        if (pc.connectionState === "failed") {
          try {
            pc.restartIce();
          } catch {
            // ignore
          }
        }
        if (pc.connectionState === "closed") {
          removePeer(remoteSocketId);
        }
      };
      pc.oniceconnectionstatechange = () => {
        logPeerConnection(`ice:${remoteSocketId}`, pc);
      };

      pc.onnegotiationneeded = () => {
        if (pc.signalingState !== "stable") return;
        if (
          !shouldCreateOffer(
            localUserIdRef.current,
            socketRef.current?.id,
            peer.userId,
            remoteSocketId
          )
        ) {
          return;
        }
        void negotiate(pc, remoteSocketId);
      };

      if (pc.getTransceivers().length === 0) {
        pc.addTransceiver("audio", { direction: "sendrecv" });
        pc.addTransceiver("video", { direction: "sendrecv" });
      }
      void attachLocalTracks(pc);

      if (initiator) {
        void negotiate(pc, remoteSocketId);
      }

      return pc;
    },
    [attachLocalTracks, negotiate, removePeer, upsertRemote]
  );

  const emitMeetingEvent = useCallback((event: string, payload: unknown) => {
    socketRef.current?.emit(event, payload);
  }, []);

  const sendMeetingChat = useCallback((message: string) => {
    return new Promise<MeetingChatMessageDto>((resolve, reject) => {
      const socket = socketRef.current;
      if (!socket?.connected) {
        reject(new Error("Chat is not connected."));
        return;
      }
      const timer = window.setTimeout(() => {
        reject(new Error("Chat send timed out."));
      }, 15000);
      socket.emit(
        "meeting:chat:send",
        { message },
        (response?: {
          ok?: boolean;
          error?: string;
          message?: MeetingChatMessageDto;
        }) => {
          window.clearTimeout(timer);
          if (response?.ok && response.message) {
            resolve(response.message);
            return;
          }
          reject(new Error(response?.error || "Unable to send message."));
        }
      );
    });
  }, []);

  const onMeetingEvent = useCallback(
    (event: string, handler: (payload: unknown) => void) => {
      let bucket = meetingEventHandlersRef.current.get(event);
      if (!bucket) {
        bucket = new Set();
        meetingEventHandlersRef.current.set(event, bucket);
      }
      bucket.add(handler);
      return () => {
        meetingEventHandlersRef.current.get(event)?.delete(handler);
      };
    },
    []
  );

  const leaveCall = useCallback(() => {
    if (rosterPollRef.current) {
      window.clearInterval(rosterPollRef.current);
      rosterPollRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.emit("leave");
    }
    for (const socketId of [...peersRef.current.keys()]) {
      removePeer(socketId);
    }
    if (socketRef.current) {
      socketRef.current.removeAllListeners();
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    pendingPeersRef.current = [];
    setRemotes([]);
    setSignalReady(false);
  }, [removePeer]);

  const createPeerRef = useRef(createPeer);
  const leaveCallRef = useRef(leaveCall);
  const removePeerRef = useRef(removePeer);
  createPeerRef.current = createPeer;
  leaveCallRef.current = leaveCall;
  removePeerRef.current = removePeer;

  useEffect(() => {
    if (!meetingId) return;
    let cancelled = false;

    const start = async () => {
      const [tokenResult, iceResult] = await Promise.all([
        apiRequest<{ token: string; meeting_id: number }>(
          `/api/meetings/${meetingId}/signal`,
          { method: "POST" }
        ),
        apiRequest<{ iceServers: RTCIceServer[] }>("/api/webrtc/ice"),
      ]);
      if (cancelled) return;
      if (!tokenResult.ok || !tokenResult.data?.token) {
        setCallError(tokenResult.message || "Not allowed to join this meeting.");
        return;
      }
      iceServersRef.current = iceResult.data?.iceServers ?? [
        { urls: "stun:stun.l.google.com:19302" },
      ];

      const socket = io(signalingUrl(), {
        auth: { token: tokenResult.data.token },
        transports: ["websocket", "polling"],
        forceNew: true,
        multiplex: false,
        autoConnect: false,
      });
      if (cancelled) {
        socket.disconnect();
        return;
      }
      socketRef.current = socket;
      const joinedAt = Date.now();

      const fetchParticipants = () => {
        if (socket.connected) socket.emit("get-participants");
      };

      const applyRoster = (participants: SignalPeer[] | undefined, source: string) => {
        const list = Array.isArray(participants) ? participants : [];
        console.log("[SIGNAL] room-participants", source, list);
        const remotesOnly = [];
        const seen = new Set<string>();
        for (const peer of list) {
          const normalized = normalizeSignalPeer(peer);
          if (!normalized) continue;
          if (isSelfPeer(normalized, socket.id, localUserIdRef.current)) continue;
          const userKey = asUserIdString(normalized.userId) || peerSocketKey(normalized.socketId);
          if (!userKey || seen.has(userKey)) continue;
          seen.add(userKey);
          remotesOnly.push(normalized);
        }
        for (const peer of remotesOnly) {
          console.log("[REMOTE USER RECEIVED]", {
            id: String(peer.userId),
            name: peer.fullName,
            email: peer.email,
            socketId: peer.socketId,
          });
          createPeerRef.current(peer, "auto");
        }
      };

      const adoptRemote = (peer: SignalPeer | undefined, source: string) => {
        const normalized = peer ? normalizeSignalPeer(peer) : null;
        if (!normalized) return;
        if (isSelfPeer(normalized, socket.id, localUserIdRef.current)) return;
        console.log("[REMOTE USER RECEIVED]", {
          id: String(normalized.userId),
          name: normalized.fullName,
          email: normalized.email,
          socketId: normalized.socketId,
        });
        console.log("[PEER JOINED EVENT RECEIVED]", {
          remoteUserId: normalized.userId,
          remoteSocketId: normalized.socketId,
          remoteName: normalized.fullName,
          source,
        });
        createPeerRef.current(normalized, "auto");
        fetchParticipants();
      };

      const dispatchMeetingEvent = (event: string, payload: unknown) => {
        meetingEventHandlersRef.current.get(event)?.forEach((handler) => handler(payload));
      };
      socket.on("transcript:start", (payload) => dispatchMeetingEvent("transcript:start", payload));
      socket.on("transcript:partial", (payload) =>
        dispatchMeetingEvent("transcript:partial", payload)
      );
      socket.on("transcript:final", (payload) => dispatchMeetingEvent("transcript:final", payload));
      socket.on("transcript:stop", (payload) => dispatchMeetingEvent("transcript:stop", payload));
      socket.on("meeting:chat:message", (payload) =>
        dispatchMeetingEvent("meeting:chat:message", payload)
      );

      let sawConnect = false;
      socket.on("connect", () => {
        console.log("[LOCAL USER]", {
          id: String(localUserIdRef.current ?? ""),
          name: localUser?.name,
          email: localUser?.email,
        });
        console.log("[CLIENT IDENTITY]", {
          userId: localUserIdRef.current,
          userName: localUser?.name,
          socketId: socket.id,
          meetingId: String(meetingId),
          joinedAt,
        });
        console.log("[ROOM USER]", {
          meetingId: String(meetingId),
          userId: localUserIdRef.current,
          userName: localUser?.name,
          socketId: socket.id,
        });
        socket.emit("media-state", mediaStateRef.current);
        socket.emit("get-participants");
        setSignalReady(true);
        if (sawConnect) {
          dispatchMeetingEvent("signal:reconnect", {});
        }
        sawConnect = true;
      });

      socket.on("connect_error", (error) => {
        console.error("[SIGNAL] connect_error", error.message);
        setCallError("Could not connect to the meeting signaling server.");
      });

      socket.on("room-participants", (participants: SignalPeer[]) => {
        applyRoster(participants, "room-participants");
      });

      socket.on("participants-updated", (participants: SignalPeer[]) => {
        applyRoster(participants, "participants-updated");
      });

      socket.on("participant-joined", (peer: SignalPeer) => {
        console.log("[SIGNAL] participant-joined", peer);
        adoptRemote(peer, "participant-joined");
      });

      socket.on("participant_joined", (peer: SignalPeer) => {
        console.log("[SIGNAL] participant_joined", peer);
        adoptRemote(peer, "participant_joined");
      });

      socket.on("peer-joined", (peer: SignalPeer) => {
        adoptRemote(peer, "peer-joined");
      });

      socket.on("meeting_status_changed", () => {
        fetchParticipants();
      });
      socket.on("meeting:participants-updated", () => {
        fetchParticipants();
      });

      socket.on(
        "offer",
        async ({
          from,
          sdp,
          user,
        }: {
          from: string;
          sdp: RTCSessionDescriptionInit;
          user?: SignalPeer;
        }) => {
          if (!from || !sdp) return;
          const fromSocketId = peerSocketKey(from);
          if (!fromSocketId || fromSocketId === socket.id) return;
          console.log("[OFFER RECEIVED]", {
            from,
            to: socket.id,
            fromUserId: user?.userId,
            fromSocketId,
          });
          const remotePeer = normalizeSignalPeer(
            {
              socketId: peerSocketKey(user?.socketId || fromSocketId),
              userId: user?.userId ?? user?.id,
              fullName: user?.fullName || user?.name,
              email: user?.email,
              profileImage: user?.profileImage ?? null,
              cameraOn: user?.cameraOn,
              micOn: user?.micOn,
            },
            fromSocketId
          );
          if (!remotePeer) return;
          if (isSelfPeer(remotePeer, socket.id, localUserIdRef.current)) return;
          const pc = createPeerRef.current(remotePeer, "answer");
          if (!pc) return;
          const polite = !shouldCreateOffer(
            localUserIdRef.current,
            socket.id,
            remotePeer.userId,
            remotePeer.socketId
          );
          const offerCollision =
            Boolean(makingOfferRef.current.get(fromSocketId)) || pc.signalingState !== "stable";
          if (offerCollision) {
            if (!polite) {
              console.log("[OFFER IGNORED glare]", { from: fromSocketId, to: socket.id });
              return;
            }
            if (pc.signalingState === "have-local-offer") {
              try {
                await pc.setLocalDescription({ type: "rollback" });
              } catch {
                return;
              }
            } else {
              return;
            }
          }
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await attachLocalTracks(pc);
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit("answer", { to: fromSocketId, sdp: pc.localDescription });
          console.log("[ANSWER CREATED]", {
            toUserId: remotePeer.userId,
            toSocketId: fromSocketId,
          });
          console.log("[ANSWER SENT]", { from: socket.id, to: fromSocketId });
          await flushIce(fromSocketId, pc);
          logPeerConnection(`answer:${fromSocketId}`, pc);
        }
      );

      socket.on(
        "answer",
        async ({ from, sdp }: { from: string; sdp: RTCSessionDescriptionInit }) => {
          const fromSocketId = peerSocketKey(from);
          const pc = peersRef.current.get(fromSocketId);
          if (!pc || !sdp) return;
          if (pc.signalingState !== "have-local-offer") return;
          console.log("[ANSWER RECEIVED]", { from: fromSocketId, to: socket.id, fromUserId: fromSocketId });
          await pc.setRemoteDescription(new RTCSessionDescription(sdp));
          await flushIce(fromSocketId, pc);
        }
      );

      socket.on(
        "ice-candidate",
        async ({
          from,
          candidate,
        }: {
          from: string;
          candidate: RTCIceCandidateInit;
        }) => {
          const fromSocketId = peerSocketKey(from);
          const pc = peersRef.current.get(fromSocketId);
          if (!candidate) return;
          console.log("[ICE RECEIVE]", { from: fromSocketId, to: socket.id });
          console.log("[ICE RECEIVED]", { from: fromSocketId, to: socket.id });
          if (!pc || !pc.remoteDescription) {
            const queued = iceQueueRef.current.get(fromSocketId) ?? [];
            queued.push(candidate);
            iceQueueRef.current.set(fromSocketId, queued);
            return;
          }
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch {
            // ignore early candidates
          }
        }
      );

      socket.on("participant-left", ({ socketId }: { socketId: string }) => {
        const key = peerSocketKey(socketId);
        if (key) removePeerRef.current(key);
      });

      socket.on(
        "peer-media-state",
        ({
          socketId,
          userId,
          cameraOn,
          micOn,
          screenSharing,
        }: {
          socketId: string;
          userId?: number | string;
          cameraOn: boolean;
          micOn: boolean;
          screenSharing?: boolean;
        }) => {
          setRemotes((current) =>
            current.map((item) =>
              item.socketId === peerSocketKey(socketId) ||
              (asUserIdString(userId) && asUserIdString(item.userId) === asUserIdString(userId))
                ? {
                    ...item,
                    cameraOn: cameraOn === true,
                    micOn: micOn === true,
                    screenSharing: screenSharing === true,
                  }
                : item
            )
          );
        }
      );

      if (rosterPollRef.current) window.clearInterval(rosterPollRef.current);
      rosterPollRef.current = window.setInterval(() => {
        fetchParticipants();
      }, 2000);
      if (!cancelled) socket.connect();
    };

    void start();

    return () => {
      cancelled = true;
      leaveCallRef.current();
    };
  }, [meetingId]);

  useEffect(() => {
    void pushLocalMediaToPeers();
  }, [
    localStream,
    mediaState?.cameraOn,
    mediaState?.micOn,
    mediaState?.screenSharing,
    pushLocalMediaToPeers,
  ]);

  useEffect(() => {
    socketRef.current?.emit("media-state", mediaStateRef.current);
  }, [mediaState?.cameraOn, mediaState?.micOn, mediaState?.screenSharing]);

  return {
    remotes,
    callError,
    leaveCall,
    signalReady,
    emitMeetingEvent,
    onMeetingEvent,
    sendMeetingChat,
  };
}
