import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "rideflow_session";

const PROTECTED_PREFIXES = ["/account", "/driver", "/admin", "/booking"];

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const needsSession = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );

  if (!needsSession) {
    return NextResponse.next();
  }

  // Coarse redirect only; every Server Component, Action, and Route Handler
  // enforces DB-backed authorization via requireRole().
  const hasCookie = Boolean(request.cookies.get(SESSION_COOKIE_NAME)?.value);
  if (!hasCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/account/:path*", "/driver/:path*", "/admin/:path*", "/booking/:path*"],
};
