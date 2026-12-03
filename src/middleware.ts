import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/server/auth/session";
import {
  dashboardPathForRole,
  extractRoleFromSessionClaims,
  isClerkEnabled,
} from "@/server/auth/roles";

const isProtectedRoute = createRouteMatcher([
  "/account(.*)",
  "/driver(.*)",
  "/admin(.*)",
  "/booking(.*)",
]);
const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
const isDriverRoute = createRouteMatcher(["/driver(.*)"]);

async function enforceAccess(
  request: NextRequest,
  clerkUserId: string | null,
  clerkSessionClaims: unknown
) {
  const { pathname, search } = request.nextUrl;
  if (!isProtectedRoute(request)) {
    return NextResponse.next();
  }

  let isAuthenticated = Boolean(clerkUserId);
  let tokenRole = clerkUserId
    ? extractRoleFromSessionClaims(clerkSessionClaims)
    : null;

  // Fallback for one-click seeded Demo/Test accounts
  if (!isAuthenticated) {
    const demoCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (demoCookie) {
      const payload = await verifySessionToken(demoCookie);
      if (payload) {
        isAuthenticated = true;
        tokenRole = payload.roleHint;
      }
    }
  }

  if (!isAuthenticated) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Enforce role directly from the JWT access token when the role claim is present
  if (isAdminRoute(request) && tokenRole && tokenRole !== "ADMIN") {
    return NextResponse.redirect(
      new URL(dashboardPathForRole(tokenRole), request.url)
    );
  }

  if (
    isDriverRoute(request) &&
    tokenRole &&
    tokenRole !== "DRIVER" &&
    tokenRole !== "ADMIN"
  ) {
    return NextResponse.redirect(
      new URL(dashboardPathForRole(tokenRole), request.url)
    );
  }

  return NextResponse.next();
}

const clerkHandler = clerkMiddleware(async (auth, request) => {
  const { userId, sessionClaims } = await auth();
  return enforceAccess(request, userId, sessionClaims);
});

export default function middleware(request: NextRequest, event: never) {
  if (!isClerkEnabled()) {
    return enforceAccess(request, null, null);
  }
  return clerkHandler(request, event);
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
