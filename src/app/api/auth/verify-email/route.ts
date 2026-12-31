import { NextResponse, type NextRequest } from "next/server";
import { authEmailService, getAppBaseUrl } from "@/lib/auth/email";
import { checkRateLimit, extractClientIp } from "@/lib/auth/rate-limit";
import {
  consumeEmailVerificationToken,
  type VerificationPrismaLike,
} from "@/lib/auth/verification";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectToStatus(status: string): NextResponse {
  const target = new URL("/verify-email", getAppBaseUrl());
  target.searchParams.set("status", status);
  return NextResponse.redirect(target, 303);
}

export async function GET(request: NextRequest) {
  const clientIp = extractClientIp(request.headers);
  const ipLimit = await checkRateLimit("verifyEmailPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return redirectToStatus("unavailable");
  }
  if (!ipLimit.allowed) {
    return redirectToStatus("rate_limited");
  }

  const rawToken = request.nextUrl.searchParams.get("token");

  try {
    const result = await consumeEmailVerificationToken(
      prisma as unknown as VerificationPrismaLike,
      rawToken,
    );

    if (result.status !== "verified") {
      return redirectToStatus(result.status);
    }

    // Best-effort account confirmation email; verification stays committed even
    // if the email provider is temporarily unavailable.
    const loginUrl = `${getAppBaseUrl()}/login?verified=1`;
    void authEmailService
      .sendVerificationSuccessEmail({
        to: result.email,
        name: result.name,
        loginUrl,
      })
      .catch(() => {
        // Errors are already logged in sanitized form inside authEmailService.
      });

    return redirectToStatus("success");
  } catch (error) {
    console.error("[auth-verify-email] Verification failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return redirectToStatus("unavailable");
  }
}
