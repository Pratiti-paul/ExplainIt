import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PATH_PREFIXES = [
  "/dashboard",
  "/courses",
  "/my-learning",
  "/instructor",
  "/questions",
  "/ai-help",
  "/debug-together",
  "/thinktank",
  "/leaderboard",
  "/profile",
] as const;

function hasSessionCookie(request: NextRequest): boolean {
  return Boolean(
    request.cookies.get("__Secure-next-auth.session-token")?.value ||
      request.cookies.get("next-auth.session-token")?.value,
  );
}

function isProtectedPath(pathname: string): boolean {
  if (/^\/communities\/[^/]+\/manage(?:\/|$)/.test(pathname)) {
    return true;
  }
  return PROTECTED_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/**
 * Next.js 16 Proxy — performs fast optimistic cookie-presence checks for
 * protected application routes. Full cryptographic JWT and database
 * `sessionVersion` verification happens inside server layouts and actions.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (isProtectedPath(pathname) && !hasSessionCookie(request)) {
    const loginUrl = new URL("/login", request.url);
    const callbackUrl = `${pathname}${search}`;
    loginUrl.searchParams.set("callbackUrl", callbackUrl);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/courses/:path*",
    "/my-learning/:path*",
    "/instructor/:path*",
    "/questions/:path*",
    "/communities/:slug/manage",
    "/communities/:slug/manage/:path*",
    "/ai-help/:path*",
    "/debug-together/:path*",
    "/thinktank/:path*",
    "/leaderboard/:path*",
    "/profile/:path*",
  ],
};
