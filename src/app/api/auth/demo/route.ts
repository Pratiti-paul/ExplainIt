import { NextResponse, type NextRequest } from "next/server";
import { demoLoginRequestSchema, readDemoCredentials } from "@/lib/auth/demo";
import { checkRateLimit, extractClientIp } from "@/lib/auth/rate-limit";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isSameOriginRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") {
    return false;
  }

  const origin = request.headers.get("origin");
  if (!origin) {
    return true;
  }

  try {
    const originHost = new URL(origin).host;
    const hostHeader =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      request.nextUrl.host;
    return originHost === hostHeader;
  } catch {
    return false;
  }
}

function extractSetCookies(headers: Headers): string[] {
  if (typeof headers.getSetCookie === "function") {
    return headers.getSetCookie();
  }
  const single = headers.get("set-cookie");
  return single ? [single] : [];
}

function toCookieHeader(setCookies: readonly string[]): string {
  return setCookies
    .map((entry) => entry.split(";", 1)[0]?.trim())
    .filter((pair): pair is string => Boolean(pair))
    .join("; ");
}

function resolveInternalAuthBaseUrl(request: NextRequest): string {
  // Always target the serving app origin directly to avoid external proxy loops.
  return request.nextUrl.origin.replace(/\/+$/, "");
}

function mapDemoAuthError(errorCode: string | null): {
  status: number;
  message: string;
} {
  if (errorCode === "RATE_LIMITED") {
    return {
      status: 429,
      message: "Too many demo login attempts. Please wait a few minutes and try again.",
    };
  }
  if (errorCode === "RATE_LIMIT_UNAVAILABLE") {
    return {
      status: 503,
      message: "Demo sign-in is temporarily unavailable. Please try again in a moment.",
    };
  }
  if (errorCode === "EMAIL_NOT_VERIFIED") {
    return {
      status: 503,
      message: "This demo account is not yet verified. Please complete demo account setup.",
    };
  }
  return {
    status: 401,
    message: "Demo login could not be completed. Please verify demo account configuration.",
  };
}

/**
 * One-click recruiter demo login endpoint.
 *
 * Security design:
 * - Accepts only `{ role: "student" | "instructor" }` from the browser.
 * - Reads credentials solely from server-only environment variables.
 * - Enforces same-origin protection, Upstash Redis rate limiting, and DB role check.
 * - Proxies through the real public Auth.js HTTP endpoints
 *   (`GET /api/auth/csrf` -> `POST /api/auth/callback/credentials`) so CSRF,
 *   bcrypt verification, emailVerified, Redis login rate limits, sessionVersion,
 *   and HTTP-only session cookies all run identically to normal login.
 * - Never mints JWTs manually and never exposes or logs credentials.
 */
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { error: "Cross-origin demo login requests are not allowed." },
      { status: 403 },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const ipLimit = await checkRateLimit("demoLoginPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return NextResponse.json(
      {
        error: "Demo sign-in is temporarily unavailable. Please try again in a moment.",
      },
      {
        status: 503,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      },
    );
  }
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: "Too many demo login attempts. Please wait a few minutes and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = demoLoginRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid demo account selection." },
      { status: 400 },
    );
  }

  const creds = readDemoCredentials(parsed.data.role);
  if (!creds) {
    return NextResponse.json(
      { error: "This demo account is not configured right now." },
      { status: 503 },
    );
  }

  // Ensure the configured demo account exists and matches the exact expected
  // database role before invoking authentication.
  const targetUser = await prisma.user.findUnique({
    where: { email: creds.email },
    select: { id: true, role: true },
  });
  if (!targetUser || targetUser.role !== creds.expectedRole) {
    return NextResponse.json(
      {
        error:
          "This demo account is not properly provisioned yet. Please run demo setup with dedicated accounts.",
      },
      { status: 503 },
    );
  }

  const redirectTo =
    parsed.data.role === "instructor" ? "/instructor/dashboard" : "/dashboard";

  try {
    const internalBase = resolveInternalAuthBaseUrl(request);

    // 1. Obtain a real Auth.js CSRF token and cookie.
    const csrfRes = await fetch(`${internalBase}/api/auth/csrf`, {
      method: "GET",
      cache: "no-store",
    });

    if (!csrfRes.ok) {
      return NextResponse.json(
        { error: "Demo sign-in is temporarily unavailable. Please try again shortly." },
        { status: 503 },
      );
    }

    const csrfData = (await csrfRes.json()) as { csrfToken?: string };
    const csrfToken = csrfData.csrfToken?.trim();
    const csrfCookies = extractSetCookies(csrfRes.headers);
    if (!csrfToken || csrfCookies.length === 0) {
      return NextResponse.json(
        { error: "Demo sign-in is temporarily unavailable. Please try again shortly." },
        { status: 503 },
      );
    }

    // 2. Submit credentials to the real Auth.js Credentials callback endpoint.
    const formBody = new URLSearchParams({
      email: creds.email,
      password: creds.password,
      rememberMe: "false",
      csrfToken,
      json: "true",
      callbackUrl: redirectTo,
    });

    const forwardHeaders: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: toCookieHeader(csrfCookies),
    };
    const forwardedFor = request.headers.get("x-forwarded-for");
    const realIp = request.headers.get("x-real-ip");
    if (forwardedFor) forwardHeaders["x-forwarded-for"] = forwardedFor;
    if (realIp) forwardHeaders["x-real-ip"] = realIp;

    const callbackRes = await fetch(
      `${internalBase}/api/auth/callback/credentials`,
      {
        method: "POST",
        headers: forwardHeaders,
        body: formBody.toString(),
        redirect: "manual",
        cache: "no-store",
      },
    );

    const emittedCookies = extractSetCookies(callbackRes.headers);
    let callbackUrlHeader: string | null = callbackRes.headers.get("location");
    if (!callbackUrlHeader) {
      try {
        const json = (await callbackRes.json()) as { url?: string };
        callbackUrlHeader = typeof json?.url === "string" ? json.url : null;
      } catch {
        callbackUrlHeader = null;
      }
    }

    if (callbackUrlHeader) {
      try {
        const parsedUrl = new URL(callbackUrlHeader, internalBase);
        const errorCode = parsedUrl.searchParams.get("error");
        if (errorCode) {
          const mapped = mapDemoAuthError(errorCode);
          return NextResponse.json(
            { error: mapped.message },
            { status: mapped.status },
          );
        }
      } catch {
        // Fall through to session cookie verification.
      }
    }

    const hasSessionCookie = emittedCookies.some(
      (cookie) =>
        cookie.startsWith("next-auth.session-token=") ||
        cookie.startsWith("__Secure-next-auth.session-token="),
    );

    if (!hasSessionCookie) {
      const mapped = mapDemoAuthError(null);
      return NextResponse.json(
        { error: mapped.message },
        { status: mapped.status },
      );
    }

    const response = NextResponse.json(
      { ok: true, redirectTo },
      { status: 200 },
    );
    for (const cookie of emittedCookies) {
      response.headers.append("set-cookie", cookie);
    }
    return response;
  } catch (error) {
    console.error("[auth-demo] Demo login failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { error: "Demo sign-in is temporarily unavailable. Please try again shortly." },
      { status: 503 },
    );
  }
}
