import fs from "fs";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

const SIGNALING_PURPOSE = "meeting-signal";
const USER_REALTIME_PURPOSE = "user-realtime";
const INTERNAL_EMIT_PURPOSE = "internal-emit";

const ALLOWED_EVENTS = new Set([
  "notification:new",
  "workspace-invitation",
  "workspace-invitation-responded",
  "meeting-call",
  "meeting-call-accepted",
  "meeting-call-declined",
  "meeting-call-cancelled",
  "meeting-call-status",
  "meeting_status_changed",
  "meeting:participants-updated",
  "participant_joined",
  "participant_left",
  "direct-message",
  "direct-message-read",
  "direct-message-typing",
]);

function loadEnvLocal() {
  const file = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const i = line.indexOf("=");
    if (i === -1) continue;
    const key = line.slice(0, i);
    const value = line.slice(i + 1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function jwtSecret() {
  return process.env.JWT_SECRET || "";
}

function verifyMeetingToken(token) {
  const secret = jwtSecret();
  if (!secret || !token) return null;
  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded || typeof decoded !== "object") return null;
    if (decoded.purpose !== SIGNALING_PURPOSE) return null;
    const meetingId = Number(decoded.meeting_id);
    const userId = Number(decoded.user_id);
    if (!Number.isInteger(meetingId) || !Number.isInteger(userId) || meetingId <= 0 || userId <= 0) {
      return null;
    }
    return {
      kind: "meeting",
      meetingId,
      userId,
      fullName: String(decoded.full_name || "Participant"),
      email: String(decoded.email || ""),
      profileImage: decoded.profile_image || null,
    };
  } catch {
    return null;
  }
}

function verifyUserToken(token) {
  const secret = jwtSecret();
  if (!secret || !token) return null;
  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded || typeof decoded !== "object") return null;
    if (decoded.purpose !== USER_REALTIME_PURPOSE) return null;
    const userId = Number(decoded.user_id);
    if (!Number.isInteger(userId) || userId <= 0) return null;
    return { kind: "user", userId };
  } catch {
    return null;
  }
}

function verifyInternalToken(authHeader) {
  const secret = jwtSecret();
  if (!secret || !authHeader) return false;
  const token = String(authHeader).replace(/^Bearer\s+/i, "");
  try {
    const decoded = jwt.verify(token, secret);
    return Boolean(decoded && decoded.purpose === INTERNAL_EMIT_PURPOSE);
  } catch {
    return false;
  }
}

function roomName(meetingId) {
  const id = Number(String(meetingId ?? "").trim());
  return `meeting:${Number.isInteger(id) && id > 0 ? String(id) : String(meetingId)}`;
}

function userRoom(userId) {
  return `user:${userId}`;
}

function publicPeer(socket) {
  return {
    socketId: socket.id,
    id: String(socket.data.userId),
    userId: String(socket.data.userId),
    name: socket.data.fullName,
    fullName: socket.data.fullName,
    email: socket.data.email || "",
    profileImage: socket.data.profileImage,
    cameraOn: socket.data.cameraOn === true,
    micOn: socket.data.micOn === true,
    screenSharing: socket.data.screenSharing === true,
  };
}

function sameMeetingId(left, right) {
  return Number(left) === Number(right) && Number(left) > 0;
}

function listMeetingPeers(meetingId, exceptSocketId) {
  const others = [];
  for (const peer of io.sockets.sockets.values()) {
    if (exceptSocketId && peer.id === exceptSocketId) continue;
    if (peer.data.kind !== "meeting") continue;
    if (!sameMeetingId(peer.data.meetingId, meetingId)) continue;
    others.push(publicPeer(peer));
  }
  return others;
}

function listAllMeetingMembers(meetingId) {
  return listMeetingPeers(meetingId);
}

function broadcastParticipantRoster(meetingId, exceptSocketId) {
  const room = roomName(meetingId);
  const members = listMeetingPeers(meetingId, exceptSocketId);
  console.info("[PARTICIPANTS BROADCAST]", {
    meetingId: String(meetingId),
    members: members.map((item) => ({
      userId: String(item.userId),
      name: item.fullName,
      socketId: item.socketId,
      cameraOn: item.cameraOn,
      micOn: item.micOn,
      screenSharing: item.screenSharing,
    })),
  });
  io.to(room).emit("participants-updated", members);
  io.to(room).emit("room-participants", members);
  if (exceptSocketId) {
    const leftover = io.sockets.sockets.get(exceptSocketId);
    leftover?.emit("participants-updated", members);
    leftover?.emit("room-participants", members);
  }
}

function meetingMemberLogs(meetingId, extraExceptId) {
  return [...io.sockets.sockets.values()]
    .filter(
      (item) =>
        item.data.kind === "meeting" &&
        sameMeetingId(item.data.meetingId, meetingId) &&
        item.id !== extraExceptId
    )
    .map((item) => ({
      socketId: item.id,
      userId: item.data.userId,
      name: item.data.fullName,
    }));
}

function logRoomUsers(meetingId, extraExceptId) {
  const members = meetingMemberLogs(meetingId, extraExceptId);
  console.info("[ROOM USERS]", {
    meetingId: String(meetingId),
    members,
  });
  console.info("[ROOM MEMBERS]", {
    meetingId: String(meetingId),
    members,
  });
  console.info(`[SERVER ROOM ${meetingId}]`, members);
}

function eachOtherMeetingSocket(meetingId, exceptSocketId, fn) {
  for (const peer of io.sockets.sockets.values()) {
    if (peer.id === exceptSocketId) continue;
    if (peer.data.kind !== "meeting") continue;
    if (!sameMeetingId(peer.data.meetingId, meetingId)) continue;
    fn(peer);
  }
}

function notifyRoomJoin(meetingId, newSocket) {
  const room = roomName(meetingId);
  const joined = publicPeer(newSocket);
  const members = listAllMeetingMembers(meetingId);
  console.info("[SERVER -> NEW USER]", {
    toSocketId: newSocket.id,
    existingUsers: members
      .filter((peer) => peer.socketId !== newSocket.id)
      .map((peer) => ({
        userId: peer.userId,
        socketId: peer.socketId,
        userName: peer.fullName,
      })),
  });
  newSocket.to(room).emit("participant_joined", joined);
  newSocket.to(room).emit("participant-joined", joined);
  newSocket.to(room).emit("peer-joined", joined);
  eachOtherMeetingSocket(meetingId, newSocket.id, (peer) => {
    console.info("[SERVER -> EXISTING USER]", {
      toSocketId: peer.id,
      newUser: joined.userId,
      newSocketId: joined.socketId,
      userName: joined.fullName,
    });
  });
  broadcastParticipantRoster(meetingId);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8") || "{}";
        resolve(JSON.parse(raw));
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

function stripSlash(url) {
  return String(url || "").replace(/\/$/, "");
}

function appUrl() {
  const configured = stripSlash(process.env.NEXT_PUBLIC_APP_URL);
  if (configured) return configured;
  return "http://127.0.0.1:3000";
}

async function persistMeetingChat(meetingId, userId, message) {
  const token = jwt.sign(
    {
      purpose: INTERNAL_EMIT_PURPOSE,
      meeting_id: Number(meetingId),
      user_id: Number(userId),
    },
    jwtSecret(),
    {
      expiresIn: "30s",
    }
  );
  const response = await fetch(`${appUrl()}/api/internal/meeting-messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ message }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload?.success || !payload.data) {
    const error = new Error(payload?.message || "Unable to save chat message.");
    error.status = response.status;
    throw error;
  }
  return payload.data;
}

loadEnvLocal();

const port = Number(process.env.PORT || process.env.SIGNALING_PORT || 3002);
const allowedOrigins = (() => {
  const origins = new Set();
  const appUrlOrigin = stripSlash(process.env.NEXT_PUBLIC_APP_URL);
  if (appUrlOrigin) origins.add(appUrlOrigin);
  if (process.env.NODE_ENV !== "production") {
    origins.add("http://localhost:3000");
    origins.add("http://127.0.0.1:3000");
  }
  return [...origins];
})();

const httpServer = http.createServer(async (req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("ok");
    return;
  }
  if (req.method === "GET" && (req.url === "/presence" || req.url?.startsWith("/presence?"))) {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ meetings: presenceSnapshot() }));
    return;
  }
  if (req.method === "POST" && req.url === "/internal/emit") {
    if (!verifyInternalToken(req.headers.authorization)) {
      res.writeHead(401);
      res.end("Unauthorized");
      return;
    }
    try {
      const body = await readJsonBody(req);
      const event = String(body.event || "");
      const userId = Number(body.userId);
      if (!ALLOWED_EVENTS.has(event) || !Number.isInteger(userId) || userId <= 0) {
        res.writeHead(400);
        res.end("Invalid emit");
        return;
      }
      io.to(userRoom(userId)).emit(event, body.payload ?? {});
      res.writeHead(204);
      res.end();
    } catch {
      res.writeHead(400);
      res.end("Invalid body");
    }
    return;
  }
  if (req.method === "POST" && req.url === "/internal/meeting-emit") {
    if (!verifyInternalToken(req.headers.authorization)) {
      res.writeHead(401);
      res.end("Unauthorized");
      return;
    }
    try {
      const body = await readJsonBody(req);
      const event = String(body.event || "");
      const meetingId = Number(String(body.meetingId ?? "").trim());
      if (!ALLOWED_EVENTS.has(event) || !Number.isInteger(meetingId) || meetingId <= 0) {
        res.writeHead(400);
        res.end("Invalid emit");
        return;
      }
      io.to(roomName(meetingId)).emit(event, body.payload ?? {});
      res.writeHead(204);
      res.end();
    } catch {
      res.writeHead(400);
      res.end("Invalid body");
    }
    return;
  }
  res.writeHead(404);
  res.end();
});

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
});

const PRESENCE_ROOM = "presence";
/** meetingId -> userId -> Set<socketId> */
const meetingPresence = new Map();

function parsePositiveId(value) {
  const id = Number(String(value ?? "").trim());
  return Number.isInteger(id) && id > 0 ? id : 0;
}

function presenceKey(value) {
  const id = parsePositiveId(value);
  return id ? String(id) : "";
}

function presenceCount(meetingId) {
  const users = meetingPresence.get(presenceKey(meetingId));
  return users ? users.size : 0;
}

function presenceUserIds(meetingId) {
  const users = meetingPresence.get(presenceKey(meetingId));
  return users ? [...users.keys()] : [];
}

function presenceSnapshot() {
  const meetings = {};
  for (const [meetingId, users] of meetingPresence.entries()) {
    meetings[String(meetingId)] = users.size;
  }
  return meetings;
}

function addPresence(meetingId, userId, socketId) {
  const meetingKey = presenceKey(meetingId);
  const userKey = presenceKey(userId);
  if (!meetingKey || !userKey) return "";
  let users = meetingPresence.get(meetingKey);
  if (!users) {
    users = new Map();
    meetingPresence.set(meetingKey, users);
  }
  let sockets = users.get(userKey);
  if (!sockets) {
    sockets = new Set();
    users.set(userKey, sockets);
  }
  sockets.add(socketId);
  return meetingKey;
}

function removePresence(meetingId, userId, socketId) {
  const meetingKey = presenceKey(meetingId);
  const userKey = presenceKey(userId);
  const users = meetingPresence.get(meetingKey);
  if (!users) return meetingKey;
  const sockets = users.get(userKey);
  if (!sockets) return meetingKey;
  sockets.delete(socketId);
  if (sockets.size === 0) users.delete(userKey);
  if (users.size === 0) meetingPresence.delete(meetingKey);
  return meetingKey;
}

function removeSocketFromPresence(socketId) {
  const touched = [];
  for (const [meetingId, users] of meetingPresence.entries()) {
    for (const [userId, sockets] of users.entries()) {
      if (!sockets.has(socketId)) continue;
      sockets.delete(socketId);
      if (sockets.size === 0) users.delete(userId);
      touched.push(String(meetingId));
    }
    if (users.size === 0) meetingPresence.delete(meetingId);
  }
  return [...new Set(touched)];
}

function emitToUserSockets(event, payload) {
  for (const socket of io.sockets.sockets.values()) {
    if (socket.data.kind === "user") {
      socket.emit(event, payload);
    }
  }
}

function broadcastPresence(meetingId) {
  const meetingKey = presenceKey(meetingId);
  if (!meetingKey) return;
  const activeParticipantCount = presenceCount(meetingKey);
  const userSocketCount = [...io.sockets.sockets.values()].filter(
    (socket) => socket.data.kind === "user"
  ).length;
  console.info("[SERVER PRESENCE]", {
    meetingId: meetingKey,
    activeCount: activeParticipantCount,
    activeUserIds: presenceUserIds(meetingKey),
    userSocketCount,
  });
  const payload = {
    meetingId: meetingKey,
    activeParticipantCount,
  };
  io.emit("meeting:presence:update", payload);
}

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  const meeting = verifyMeetingToken(token);
  if (meeting) {
    socket.data.kind = "meeting";
    socket.data.meetingId = meeting.meetingId;
    socket.data.userId = meeting.userId;
    socket.data.fullName = meeting.fullName;
    socket.data.email = meeting.email || "";
    socket.data.profileImage = meeting.profileImage;
    socket.data.cameraOn = false;
    socket.data.micOn = false;
    next();
    return;
  }
  const user = verifyUserToken(token);
  if (user) {
    socket.data.kind = "user";
    socket.data.userId = user.userId;
    next();
    return;
  }
  next(new Error("Unauthorized"));
});

io.on("connection", (socket) => {
  if (socket.data.kind === "user") {
    socket.join(userRoom(socket.data.userId));
    socket.join(PRESENCE_ROOM);
    socket.emit("meeting:presence:snapshot", { meetings: presenceSnapshot() });
    socket.emit("meeting:presence:get-all", presenceSnapshot());
    const sendSnapshot = () => {
      const data = presenceSnapshot();
      socket.emit("meeting:presence:snapshot", { meetings: data });
      socket.emit("meeting:presence:get-all", data);
    };
    socket.on("meeting:presence:snapshot", sendSnapshot);
    socket.on("meeting:presence:get-all", sendSnapshot);
    socket.on("meeting:presence:join", (payload = {}) => {
      const meetingId = presenceKey(payload.meetingId);
      const userId = presenceKey(socket.data.userId);
      console.info("[PRESENCE JOIN RECEIVED]", {
        meetingId: meetingId || payload.meetingId,
        userId: userId || socket.data.userId,
        socketId: socket.id,
        rawPayload: payload,
      });
      if (!meetingId || !userId) return;
      addPresence(meetingId, userId, socket.id);
      socket.join(roomName(meetingId));
      console.log("[SERVER PRESENCE]", {
        meetingId,
        userId,
        activeUsers: presenceUserIds(meetingId),
        activeCount: presenceCount(meetingId),
      });
      broadcastPresence(meetingId);
    });
    socket.on("meeting:presence:leave", (payload = {}) => {
      const meetingId = presenceKey(payload.meetingId);
      const userId = presenceKey(socket.data.userId);
      if (!meetingId || !userId) return;
      removePresence(meetingId, userId, socket.id);
      socket.leave(roomName(meetingId));
      broadcastPresence(meetingId);
    });
    socket.on("disconnect", () => {
      const touched = removeSocketFromPresence(socket.id);
      for (const meetingId of touched) broadcastPresence(meetingId);
    });
    return;
  }

  const meetingId = socket.data.meetingId;
  const room = roomName(meetingId);

  void (async () => {
    await socket.join(room);
    addPresence(meetingId, socket.data.userId, socket.id);
    console.log("[SERVER PRESENCE]", {
      meetingId: presenceKey(meetingId),
      userId: presenceKey(socket.data.userId),
      activeUsers: presenceUserIds(meetingId),
      activeCount: presenceCount(meetingId),
      source: "meeting-room-socket",
    });
    broadcastPresence(meetingId);
    logRoomUsers(meetingId);
    console.info("[NEW USER JOINED]", {
      newUserId: socket.data.userId,
      newSocketId: socket.id,
      meetingId: String(meetingId),
    });
    notifyRoomJoin(meetingId, socket);
    setTimeout(() => {
      if (!io.sockets.sockets.get(socket.id)) return;
      notifyRoomJoin(meetingId, socket);
    }, 400);
  })();

  socket.on("get-participants", () => {
    const members = listAllMeetingMembers(meetingId);
    console.info("[ROOM MEMBER PAYLOAD]", {
      toUserId: String(socket.data.userId),
      toSocketId: socket.id,
      members: members.map((item) => ({
        userId: String(item.userId),
        name: item.fullName,
        socketId: item.socketId,
      })),
    });
    socket.emit("participants-updated", members);
    socket.emit("room-participants", members);
  });

  socket.on("offer", ({ to, sdp }) => {
    if (typeof to !== "string" || !sdp) return;
    const target = io.sockets.sockets.get(to);
    if (!target || target.data.kind !== "meeting" || !sameMeetingId(target.data.meetingId, meetingId)) {
      return;
    }
    target.emit("offer", { from: socket.id, sdp, user: publicPeer(socket) });
  });

  socket.on("answer", ({ to, sdp }) => {
    if (typeof to !== "string" || !sdp) return;
    const target = io.sockets.sockets.get(to);
    if (!target || target.data.kind !== "meeting" || !sameMeetingId(target.data.meetingId, meetingId)) {
      return;
    }
    target.emit("answer", { from: socket.id, sdp });
  });

  socket.on("media-state", ({ cameraOn, micOn, screenSharing }) => {
    socket.data.cameraOn = cameraOn === true;
    socket.data.micOn = micOn === true;
    socket.data.screenSharing = screenSharing === true;
    const payload = {
      socketId: socket.id,
      userId: socket.data.userId,
      cameraOn: socket.data.cameraOn,
      micOn: socket.data.micOn,
      screenSharing: socket.data.screenSharing,
    };
    socket.to(room).emit("peer-media-state", payload);
    broadcastParticipantRoster(meetingId);
  });

  socket.on("leave", () => {
    const left = { socketId: socket.id, userId: socket.data.userId };
    socket.to(room).emit("participant-left", left);
    socket.to(room).emit("participant_left", left);
    removePresence(meetingId, socket.data.userId, socket.id);
    broadcastPresence(meetingId);
    socket.leave(room);
    broadcastParticipantRoster(meetingId, socket.id);
    logRoomUsers(meetingId, socket.id);
  });

  socket.on("ice-candidate", ({ to, candidate }) => {
    if (typeof to !== "string" || !candidate) return;
    const target = io.sockets.sockets.get(to);
    if (!target || target.data.kind !== "meeting" || !sameMeetingId(target.data.meetingId, meetingId)) {
      return;
    }
    target.emit("ice-candidate", { from: socket.id, candidate });
  });

  const transcriptPayload = (event, payload = {}) => {
    const text = String(payload?.text || "").trim();
    return {
      id: payload?.id ?? null,
      meetingId: String(meetingId),
      userId: String(socket.data.userId),
      userName: socket.data.fullName,
      profileImage: socket.data.profileImage,
      text,
      isFinal: event === "transcript:final",
      timestamp: payload?.timestamp || new Date().toISOString(),
    };
  };

  socket.on("transcript:start", (payload = {}) => {
    console.log("[STT] broadcast transcript", { event: "start", userId: socket.data.userId });
    socket.to(room).emit("transcript:start", transcriptPayload("transcript:start", payload));
  });
  socket.on("transcript:partial", (payload = {}) => {
    const next = transcriptPayload("transcript:partial", payload);
    if (!next.text) return;
    socket.to(room).emit("transcript:partial", next);
  });
  socket.on("transcript:final", (payload = {}) => {
    const next = transcriptPayload("transcript:final", payload);
    if (!next.text) return;
    console.log("[STT] broadcast transcript", {
      userId: socket.data.userId,
      text: next.text,
    });
    socket.to(room).emit("transcript:final", next);
  });
  socket.on("transcript:stop", (payload = {}) => {
    socket.to(room).emit("transcript:stop", transcriptPayload("transcript:stop", payload));
  });

  socket.on("meeting:chat:send", async (payload = {}, ack) => {
    const reply = (data) => {
      if (typeof ack === "function") ack(data);
    };
    const message = String(payload?.message || "").trim();
    if (!message) {
      reply({ ok: false, error: "Message is required." });
      return;
    }
    if (message.length > 2000) {
      reply({ ok: false, error: "Message is too long." });
      return;
    }
    try {
      const saved = await persistMeetingChat(meetingId, socket.data.userId, message);
      const members = await io.in(room).fetchSockets();
      for (const member of members) {
        if (member.data?.kind === "meeting") {
          member.emit("meeting:chat:message", saved);
        }
      }
      reply({ ok: true, message: saved });
    } catch (error) {
      console.error("[meeting-chat] persist failed", error?.message || error);
      const status = Number(error?.status) || 0;
      const text =
        status === 403
          ? "You are not a participant of this meeting."
          : "Unable to send message.";
      reply({ ok: false, error: text });
    }
  });

  socket.on("disconnect", () => {
    const left = { socketId: socket.id, userId: socket.data.userId };
    socket.to(room).emit("participant-left", left);
    socket.to(room).emit("participant_left", left);
    removePresence(meetingId, socket.data.userId, socket.id);
    broadcastPresence(meetingId);
    broadcastParticipantRoster(meetingId, socket.id);
    logRoomUsers(meetingId, socket.id);
  });
});

httpServer.listen(port, "0.0.0.0", () => {
  console.log(`MeetFlow signaling listening on ${port}`);
});
