const STORAGE_KEY = "meetflow-app-state";

export function loadFromStorage<T>(fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function saveToStorage<T>(data: T): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors in prototype
  }
}

const ACTIVE_WORKSPACE_PREFIX = "meetflow-active-workspace";

export function activeWorkspaceStorageKey(userId: number): string {
  return `${ACTIVE_WORKSPACE_PREFIX}:${userId}`;
}

export function loadActiveWorkspaceId(userId: number): string {
  if (typeof window === "undefined" || !userId) return "";
  try {
    return localStorage.getItem(activeWorkspaceStorageKey(userId)) ?? "";
  } catch {
    return "";
  }
}

export function saveActiveWorkspaceId(userId: number, workspaceId: string): void {
  if (typeof window === "undefined" || !userId) return;
  try {
    if (!workspaceId) {
      localStorage.removeItem(activeWorkspaceStorageKey(userId));
      return;
    }
    localStorage.setItem(activeWorkspaceStorageKey(userId), workspaceId);
  } catch {
    // ignore quota errors
  }
}

export { STORAGE_KEY, ACTIVE_WORKSPACE_PREFIX };
