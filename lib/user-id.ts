export function toUserId(value: unknown): number | undefined {
  if (value == null || value === "") return undefined;
  const id = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isInteger(id) || id <= 0) return undefined;
  return id;
}

export function sameUserId(a: unknown, b: unknown): boolean {
  const left = toUserId(a);
  const right = toUserId(b);
  return left !== undefined && left === right;
}

export function uniqueUserIds(values: unknown[]): number[] {
  const ids = new Set<number>();
  for (const value of values) {
    const id = toUserId(value);
    if (id) ids.add(id);
  }
  return [...ids];
}
