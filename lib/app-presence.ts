import fs from "fs";
import path from "path";

const STALE_MS = 25_000;
const RETENTION_MS = 30 * 24 * 60 * 60 * 1000;
const FILE = path.join(process.cwd(), ".data", "app-presence.json");

type Store = Record<string, number>;

type GlobalQueue = {
  __meetflowAppPresenceChain?: Promise<unknown>;
};

function readStore(): Store {
  try {
    const raw = fs.readFileSync(FILE, "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Store;
  } catch {
    return {};
  }
}

function writeStore(store: Store) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(store));
}

function prune(store: Store, now = Date.now()) {
  for (const userId of Object.keys(store)) {
    if (now - Number(store[userId]) > RETENTION_MS) {
      delete store[userId];
    }
  }
}

function withStore<T>(fn: (store: Store) => T): Promise<T> {
  const g = globalThis as GlobalQueue;
  const next = (g.__meetflowAppPresenceChain ?? Promise.resolve()).then(() => {
    const store = readStore();
    prune(store);
    const result = fn(store);
    writeStore(store);
    return result;
  });
  g.__meetflowAppPresenceChain = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

export function heartbeatAppPresence(userId: number) {
  return withStore((store) => {
    if (userId > 0) store[String(userId)] = Date.now();
    return { online: true };
  });
}

export function isUserOnline(userId: number) {
  return withStore((store) => {
    const seen = Number(store[String(userId)] || 0);
    return seen > 0 && Date.now() - seen <= STALE_MS;
  });
}

export function getUserPresence(userId: number) {
  return withStore((store) => {
    const seen = Number(store[String(userId)] || 0);
    return {
      online: seen > 0 && Date.now() - seen <= STALE_MS,
      lastSeenAt: seen > 0 ? new Date(seen).toISOString() : null,
    };
  });
}

export function getUsersPresence(userIds: number[]) {
  return withStore((store) => {
    const now = Date.now();
    const map = new Map<number, { online: boolean; lastSeenAt: string | null }>();
    for (const userId of userIds) {
      const seen = Number(store[String(userId)] || 0);
      map.set(userId, {
        online: seen > 0 && now - seen <= STALE_MS,
        lastSeenAt: seen > 0 ? new Date(seen).toISOString() : null,
      });
    }
    return map;
  });
}
