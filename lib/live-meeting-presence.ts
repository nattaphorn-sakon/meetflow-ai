import fs from "fs";
import path from "path";

const STALE_MS = 12_000;
const FILE = path.join(process.cwd(), ".data", "live-presence.json");

function storeKey(meetingId: string | number): string {
  const id = Number(String(meetingId ?? "").trim());
  return Number.isInteger(id) && id > 0 ? String(id) : "";
}

type Store = Record<string, Record<string, number>>;

type GlobalQueue = {
  __meetflowLivePresenceChain?: Promise<unknown>;
};

function emptyStore(): Store {
  return {};
}

function readStore(): Store {
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return emptyStore();
    }
    return parsed as Store;
  } catch {
    return emptyStore();
  }
}

function writeStore(store: Store) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store));
}

function prune(store: Store, now = Date.now()): Store {
  for (const meetingId of Object.keys(store)) {
    const users = store[meetingId];
    if (!users) continue;
    for (const userId of Object.keys(users)) {
      if (now - Number(users[userId]) > STALE_MS) {
        delete users[userId];
      }
    }
    if (Object.keys(users).length === 0) {
      delete store[meetingId];
    }
  }
  return store;
}

export function presenceCounts(store: Store): Record<string, number> {
  const meetings: Record<string, number> = {};
  for (const [meetingId, users] of Object.entries(store)) {
    meetings[String(meetingId)] = Object.keys(users).length;
  }
  return meetings;
}

function withStore<T>(fn: (store: Store) => T): Promise<T> {
  const g = globalThis as GlobalQueue;
  const next = (g.__meetflowLivePresenceChain ?? Promise.resolve()).then(() => {
    const store = prune(readStore());
    const result = fn(store);
    writeStore(store);
    return result;
  });
  g.__meetflowLivePresenceChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function listLiveUserIds(meetingId: string): Promise<number[]> {
  const key = storeKey(meetingId);
  return withStore((store) => {
    prune(store);
    const users = key ? store[key] : undefined;
    if (!users) return [];
    return Object.keys(users)
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);
  });
}

export function heartbeatLivePresence(meetingId: string, userId: number) {
  const key = storeKey(meetingId);
  return withStore((store) => {
    if (!key) {
      return { meetingId: String(meetingId), activeCount: 0, meetings: presenceCounts(store) };
    }
    if (!store[key]) store[key] = {};
    store[key][String(userId)] = Date.now();
    const activeCount = Object.keys(store[key]).length;
    console.info("[SERVER PRESENCE]", {
      meetingId: key,
      userId,
      activeCount,
      activeUserIds: Object.keys(store[key]),
    });
    return { meetingId: key, activeCount, meetings: presenceCounts(store) };
  });
}

export function leaveLivePresence(meetingId: string, userId: number) {
  const key = storeKey(meetingId);
  return withStore((store) => {
    const users = key ? store[key] : undefined;
    if (users) {
      delete users[String(userId)];
      if (Object.keys(users).length === 0 && key) delete store[key];
    }
    const activeCount = key && store[key] ? Object.keys(store[key]).length : 0;
    console.info("[SERVER PRESENCE]", {
      meetingId: key,
      userId,
      activeCount,
      activeUserIds: key && store[key] ? Object.keys(store[key]) : [],
    });
    return { meetingId: key || String(meetingId), activeCount, meetings: presenceCounts(store) };
  });
}

export function snapshotLivePresence() {
  return withStore((store) => presenceCounts(store));
}

export function clearMeetingLivePresence(meetingId: string) {
  const key = storeKey(meetingId);
  return withStore((store) => {
    if (key) delete store[key];
    return {
      meetingId: key || String(meetingId),
      activeCount: 0,
      meetings: presenceCounts(store),
    };
  });
}
