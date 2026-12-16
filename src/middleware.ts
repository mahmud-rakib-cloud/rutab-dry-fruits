import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isAuthPage, isProtectedPath } from "@/lib/auth/routes";

function redirectKeepingCookies(request: NextRequest, from: NextResponse, pathname: string, search = "") {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  const res = NextResponse.redirect(url);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}

export async function middleware(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  // Cheap gate only. The authoritative checks (incl. admin role) run again in the page layouts.
  if (!user && isProtectedPath(pathname)) {
    return redirectKeepingCookies(request, response, "/login", `?next=${encodeURIComponent(pathname + search)}`);
  }
  if (user && isAuthPage(pathname)) {
    return redirectKeepingCookies(request, response, "/dashboard");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
