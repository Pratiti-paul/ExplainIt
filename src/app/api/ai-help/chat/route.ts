import { NextResponse, type NextRequest } from "next/server";
import {
  AiServiceError,
  createAiHelpStream,
  logSanitizedAiError,
} from "@/features/ai-help/ai-service";
import {
  AI_HELP_MAX_REQUEST_BYTES,
  aiChatRequestSchema,
} from "@/features/ai-help/validation";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getCurrentUser } from "@/lib/auth/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // 1. Require authenticated server-side session (never trust client userId).
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please log in to use AI Help." },
      { status: 401 },
    );
  }

  // 2. Shared Upstash Redis per-user sliding-window rate limit (fails closed).
  const rate = await checkRateLimit("aiHelpPerUser", user.id);
  if (rate.status === "unavailable") {
    return NextResponse.json(
      {
        error: "AI Help is temporarily unavailable. Please try again in a moment.",
      },
      {
        status: 503,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error:
          "You've reached the temporary AI Help request limit. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      },
    );
  }

  // 3. Enforce request payload size limit before parsing JSON.
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > AI_HELP_MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "Your conversation request is too large. Please start a new chat." },
      { status: 413 },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Unable to read request body." },
      { status: 400 },
    );
  }

  if (new TextEncoder().encode(rawBody).byteLength > AI_HELP_MAX_REQUEST_BYTES) {
    return NextResponse.json(
      { error: "Your conversation request is too large. Please start a new chat." },
      { status: 413 },
    );
  }

  let jsonPayload: unknown;
  try {
    jsonPayload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  // 4. Validate roles (user/assistant only), message length, and non-empty content.
  const parsed = aiChatRequestSchema.safeParse(jsonPayload);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues[0]?.message ?? "Invalid conversation request.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  // 5. Call Groq server-side and stream plain UTF-8 chunks progressively.
  try {
    const stream = await createAiHelpStream({
      messages: parsed.data.messages,
      signal: request.signal,
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Content-Type-Options": "nosniff",
        "X-RateLimit-Remaining": String(rate.remaining),
      },
    });
  } catch (error) {
    if (error instanceof AiServiceError) {
      const headers =
        typeof error.retryAfterSeconds === "number" &&
        error.retryAfterSeconds > 0
          ? { "Retry-After": String(error.retryAfterSeconds) }
          : undefined;
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.httpStatus, headers },
      );
    }

    logSanitizedAiError("ai-help-route", error);
    return NextResponse.json(
      { error: "Unable to generate a response right now. Please try again." },
      { status: 500 },
    );
  }
}
