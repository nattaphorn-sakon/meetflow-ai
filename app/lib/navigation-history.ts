const STACK_KEY = "meetflow-nav-stack";

const AUTH_PREFIXES = ["/login", "/register", "/forgot-password"];

let clientNavigations = 0;

function normalizePath(path: string): string {
  const [pathname] = path.split("#");
  return pathname || "/";
}

export function isAuthPath(path: string): boolean {
  const pathname = normalizePath(path).split("?")[0] ?? path;
  return AUTH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function isAppHomePath(path: string): boolean {
  const pathname = normalizePath(path).split("?")[0] ?? path;
  return pathname === "/dashboard" || pathname === "/" || pathname === "/admin";
}

export function shouldShowBackButton(path: string): boolean {
  return !isAuthPath(path) && !isAppHomePath(path);
}

function readStack(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(STACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

function writeStack(stack: string[]) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STACK_KEY, JSON.stringify(stack.slice(-40)));
  } catch {
    // ignore quota errors
  }
}

function currentHref(pathname: string): string {
  if (typeof window === "undefined") return pathname;
  return `${pathname}${window.location.search}`;
}

export function recordNavigation(pathname: string, previousPathname: string | null) {
  if (typeof window === "undefined") return;
  if (isAuthPath(pathname)) return;

  const href = currentHref(pathname);
  const stack = readStack();

  if (previousPathname && previousPathname !== pathname) {
    clientNavigations += 1;
  }

  if (
    previousPathname &&
    stack.length >= 2 &&
    stack[stack.length - 2].split("?")[0] === pathname
  ) {
    stack.pop();
    writeStack(stack);
    return;
  }

  if (stack[stack.length - 1] !== href) {
    stack.push(href);
    writeStack(stack);
  }
}

export function getPreviousAppPath(): string | null {
  const stack = readStack();
  if (stack.length < 2) return null;
  const previous = stack[stack.length - 2];
  if (!previous || isAuthPath(previous)) return null;
  return previous;
}

export function canSafelyUseHistoryBack(): boolean {
  return clientNavigations > 0;
}
