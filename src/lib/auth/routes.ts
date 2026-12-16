const PROTECTED = ["/dashboard", "/admin"];
const AUTH_PAGES = ["/login", "/register", "/forgot-password"];

const under = (path: string, base: string) => path === base || path.startsWith(base + "/");

export const isProtectedPath = (path: string) => PROTECTED.some((b) => under(path, b));
export const isAuthPage = (path: string) => AUTH_PAGES.some((b) => under(path, b));

/** Only same-site relative paths are allowed as post-login targets (prevents open redirects). */
export function safeNext(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\") || /[\r\n\t]/.test(next)) return fallback;
  return next;
}
