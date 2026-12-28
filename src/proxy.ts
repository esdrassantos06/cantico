import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { isPublicPath } from "@/lib/auth/policy";
import {
  RATE_LIMIT_RULES,
  checkRateLimit,
  getClientIp,
  rateLimitErrorMessage,
} from "@/lib/security/rate-limit";

function rateLimitRuleFor(pathname: string) {
  if (pathname.startsWith("/convite/")) return RATE_LIMIT_RULES.inviteAccept;
  if (pathname === "/redefinir") return RATE_LIMIT_RULES.passwordResetPage;
  return RATE_LIMIT_RULES.serverAction;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const mutating = request.method !== "GET" && request.method !== "HEAD";
  if (mutating && !pathname.startsWith("/api/auth")) {
    const ip = getClientIp(request.headers);
    const result = await checkRateLimit(
      `proxy:${request.method}:${pathname}:${ip}`,
      rateLimitRuleFor(pathname),
    );
    if (!result.allowed) {
      return NextResponse.json(
        { error: rateLimitErrorMessage(result.retryAfterSeconds) },
        {
          status: 429,
          headers: { "Retry-After": String(result.retryAfterSeconds) },
        },
      );
    }
  }

  if (isPublicPath(pathname)) return NextResponse.next();

  if (!getSessionCookie(request)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js|sw-precache\\.js|manifest.webmanifest|icons/|.*\\.svg$|.*\\.png$).*)",
  ],
};
