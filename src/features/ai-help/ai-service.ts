import Groq, {
  APIConnectionError,
  APIConnectionTimeoutError,
  APIError,
} from "groq-sdk";
import { EXPLAINIT_AI_SYSTEM_PROMPT } from "./system-prompt.ts";
import {
  trimConversationContext,
  type AiChatMessageInput,
} from "./validation.ts";

export const DEFAULT_GROQ_MODEL = "qwen/qwen3.8-27b";
export const DEFAULT_GROQ_FALLBACK_MODEL = "openai/gpt-oss-120b";
export const GROQ_MAX_COMPLETION_TOKENS = 1200;
export const GROQ_REQUEST_TIMEOUT_MS = 30_000;

export type AiProviderErrorCode =
  | "missing_api_key"
  | "auth_error"
  | "permission_denied"
  | "rate_limit"
  | "daily_quota"
  | "model_unavailable"
  | "timeout"
  | "network_error"
  | "empty_response"
  | "interrupted_stream"
  | "provider_error";

export class AiServiceError extends Error {
  readonly code: AiProviderErrorCode;
  readonly httpStatus: number;
  readonly retryAfterSeconds?: number;

  constructor(
    code: AiProviderErrorCode,
    message: string,
    httpStatus: number,
    options?: { retryAfterSeconds?: number },
  ) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.httpStatus = httpStatus;
    if (
      typeof options?.retryAfterSeconds === "number" &&
      Number.isFinite(options.retryAfterSeconds) &&
      options.retryAfterSeconds > 0
    ) {
      this.retryAfterSeconds = Math.ceil(options.retryAfterSeconds);
    }
  }
}

export interface GroqChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface GroqCompletionRequestBody {
  model: string;
  messages: GroqChatMessage[];
  stream: true;
  max_completion_tokens: number;
  reasoning_effort?: "none" | "default" | "low" | "medium" | "high" | null;
}

export interface GroqStreamChunk {
  choices?: Array<{
    delta?: {
      content?: string | null;
    };
  }>;
}

export interface GroqClientLike {
  chat: {
    completions: {
      create: (
        body: GroqCompletionRequestBody,
        options?: {
          signal?: AbortSignal;
          timeout?: number;
        },
      ) => Promise<AsyncIterable<GroqStreamChunk>>;
    };
  };
}

export function getGroqConfig(
  env: Record<string, string | undefined> = process.env,
): {
  apiKey: string | null;
  model: string;
  fallbackModel: string | null;
} {
  const apiKey = env.GROQ_API_KEY?.trim() || null;
  const model = env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  const configuredFallback =
    env.GROQ_FALLBACK_MODEL?.trim() || DEFAULT_GROQ_FALLBACK_MODEL;
  const fallbackModel =
    configuredFallback && configuredFallback !== model
      ? configuredFallback
      : null;

  return { apiKey, model, fallbackModel };
}

/**
 * Only Groq Qwen3 models support `reasoning_effort: "none"`.
 * Models like `openai/gpt-oss-120b` only accept `low` | `medium` | `high`.
 */
export function supportsReasoningNone(model: string): boolean {
  return /^qwen\/qwen3/i.test(model.trim());
}

/**
 * Prepends ExplainIt's protected system prompt and maps validated client roles
 * (`user` | `assistant`) to Groq chat completion messages.
 */
export function mapMessagesToGroqMessages(
  messages: readonly AiChatMessageInput[],
): GroqChatMessage[] {
  return [
    { role: "system", content: EXPLAINIT_AI_SYSTEM_PROMPT },
    ...messages.map((message) => ({
      role:
        message.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: message.content,
    })),
  ];
}

export function buildGroqRequestBody(
  model: string,
  messages: GroqChatMessage[],
): GroqCompletionRequestBody {
  const body: GroqCompletionRequestBody = {
    model,
    messages,
    stream: true,
    max_completion_tokens: GROQ_MAX_COMPLETION_TOKENS,
  };

  if (supportsReasoningNone(model)) {
    body.reasoning_effort = "none";
  }

  return body;
}

function createDefaultClient(apiKey: string): GroqClientLike {
  return new Groq({
    apiKey,
    timeout: GROQ_REQUEST_TIMEOUT_MS,
    maxRetries: 0,
  });
}

function getHeaderValue(headers: unknown, name: string): string | undefined {
  if (!headers || typeof headers !== "object") return undefined;
  if ("get" in headers && typeof headers.get === "function") {
    const val: unknown = headers.get(name);
    return typeof val === "string" ? val : undefined;
  }
  return undefined;
}

/**
 * Parses numeric seconds (e.g. `"15"`) or Groq reset-duration strings
 * (e.g. `"6.757s"`, `"250ms"`, `"1m30s"`, `"2h52m48s"`) into ceiling seconds.
 */
export function parseDurationToSeconds(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed) return undefined;

  if (/^\d+(?:\.\d+)?$/.test(trimmed)) {
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric) && numeric > 0) {
      return Math.min(86_400, Math.max(1, Math.ceil(numeric)));
    }
    return undefined;
  }

  let totalSeconds = 0;
  let matchedAny = false;
  const pattern = /(\d+(?:\.\d+)?)(ms|h|m|s)/g;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(trimmed)) !== null) {
    matchedAny = true;
    const value = Number(match[1]);
    if (!Number.isFinite(value) || value < 0) continue;
    switch (match[2]) {
      case "ms":
        totalSeconds += value / 1000;
        break;
      case "s":
        totalSeconds += value;
        break;
      case "m":
        totalSeconds += value * 60;
        break;
      case "h":
        totalSeconds += value * 3600;
        break;
    }
  }

  if (!matchedAny || totalSeconds <= 0) return undefined;
  return Math.min(86_400, Math.max(1, Math.ceil(totalSeconds)));
}

function extractRetryAfterSeconds(
  headers: unknown,
  rawMessage: string,
): number | undefined {
  const retryAfter = parseDurationToSeconds(getHeaderValue(headers, "retry-after"));
  if (retryAfter !== undefined) return retryAfter;

  const resetTokens = parseDurationToSeconds(
    getHeaderValue(headers, "x-ratelimit-reset-tokens"),
  );
  if (resetTokens !== undefined) return resetTokens;

  const resetRequests = parseDurationToSeconds(
    getHeaderValue(headers, "x-ratelimit-reset-requests"),
  );
  if (resetRequests !== undefined) return resetRequests;

  const msgMatch = rawMessage.match(/try again in\s+((?:\d+(?:\.\d+)?(?:ms|h|m|s))+)/i);
  if (msgMatch?.[1]) {
    return parseDurationToSeconds(msgMatch[1]);
  }

  return undefined;
}

function isDailyQuotaLimit(rawMessage: string, headers: unknown): boolean {
  if (
    rawMessage.includes("tokens per day") ||
    rawMessage.includes("requests per day") ||
    rawMessage.includes("(tpd)") ||
    rawMessage.includes("(rpd)") ||
    rawMessage.includes("daily limit") ||
    rawMessage.includes("daily quota")
  ) {
    return true;
  }

  const remainingRequests = getHeaderValue(
    headers,
    "x-ratelimit-remaining-requests",
  );
  const resetRequests = parseDurationToSeconds(
    getHeaderValue(headers, "x-ratelimit-reset-requests"),
  );
  if (remainingRequests === "0" && resetRequests !== undefined && resetRequests >= 300) {
    return true;
  }

  return false;
}

function formatWaitDuration(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} second${seconds === 1 ? "" : "s"}`;
  }
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) {
    return `about ${minutes} minute${minutes === 1 ? "" : "s"}`;
  }
  const hours = Math.ceil(minutes / 60);
  return `about ${hours} hour${hours === 1 ? "" : "s"}`;
}

function extractErrorDetails(error: unknown): {
  name: string;
  status: number | undefined;
  code: string | undefined;
  headers: unknown;
  rawMessage: string;
} {
  const name = error instanceof Error ? error.name : "UnknownError";
  const status =
    error instanceof APIError
      ? error.status
      : error &&
          typeof error === "object" &&
          "status" in error &&
          typeof error.status === "number"
        ? error.status
        : undefined;
  const code =
    error &&
    typeof error === "object" &&
    "code" in error &&
    typeof error.code === "string"
      ? error.code
      : undefined;
  const headers =
    error instanceof APIError
      ? error.headers
      : error && typeof error === "object" && "headers" in error
        ? error.headers
        : undefined;
  const rawMessage = error instanceof Error ? error.message.toLowerCase() : "";
  return { name, status, code, headers, rawMessage };
}

function createTimeoutError(): AiServiceError {
  return new AiServiceError(
    "timeout",
    "The AI assistant took too long to respond. Please try again.",
    504,
  );
}

/**
 * Only temporary HTTP 429 rate limits (such as TPM limits) qualify for a
 * single fallback attempt on the backup model. Auth errors, invalid requests,
 * daily quota exhaustion, and unrelated failures never trigger fallback.
 */
export function isEligibleForFallback(error: unknown): boolean {
  const { name, status, headers, rawMessage } = extractErrorDetails(error);
  const isHttp429 = status === 429 || name === "RateLimitError";
  if (!isHttp429) return false;
  return !isDailyQuotaLimit(rawMessage, headers);
}

/**
 * Maps Groq SDK/API errors to safe, user-facing AiServiceError instances
 * without ever leaking API keys, raw provider payloads, or stack traces.
 */
export function mapProviderError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) return error;

  const { name, status, code, headers, rawMessage } = extractErrorDetails(error);

  // Check timeout before generic APIConnectionError because APIConnectionTimeoutError extends it.
  if (
    error instanceof APIConnectionTimeoutError ||
    name === "APIConnectionTimeoutError" ||
    name === "AbortError" ||
    name === "TimeoutError" ||
    status === 408 ||
    status === 504 ||
    code === "ETIMEDOUT" ||
    rawMessage.includes("timeout") ||
    rawMessage.includes("timed out")
  ) {
    return createTimeoutError();
  }

  if (
    status === 401 ||
    name === "AuthenticationError" ||
    rawMessage.includes("invalid api key") ||
    rawMessage.includes("invalid_api_key") ||
    rawMessage.includes("unauthorized")
  ) {
    return new AiServiceError(
      "auth_error",
      "AI Help authentication failed on the server. Please check GROQ_API_KEY configuration.",
      502,
    );
  }

  if (
    status === 403 ||
    name === "PermissionDeniedError" ||
    rawMessage.includes("permission_denied") ||
    rawMessage.includes("forbidden") ||
    rawMessage.includes("access denied")
  ) {
    return new AiServiceError(
      "permission_denied",
      "AI Help does not have permission to access the configured Groq model or resource. Please check your Groq account permissions.",
      403,
    );
  }

  if (
    status === 429 ||
    name === "RateLimitError" ||
    rawMessage.includes("rate limit") ||
    rawMessage.includes("rate_limit") ||
    rawMessage.includes("quota") ||
    rawMessage.includes("too many requests")
  ) {
    const retryAfterSeconds = extractRetryAfterSeconds(headers, rawMessage);
    if (isDailyQuotaLimit(rawMessage, headers)) {
      const waitHint = retryAfterSeconds
        ? ` Please try again in ${formatWaitDuration(retryAfterSeconds)}.`
        : " Please try again later.";
      return new AiServiceError(
        "daily_quota",
        `AI Help has reached today's free-tier quota limit.${waitHint}`,
        429,
        { retryAfterSeconds },
      );
    }

    const waitHint = retryAfterSeconds
      ? ` Please wait ${formatWaitDuration(retryAfterSeconds)} and try again.`
      : " Please wait a moment and try again.";
    return new AiServiceError(
      "rate_limit",
      `AI Help is temporarily rate-limited.${waitHint}`,
      429,
      { retryAfterSeconds },
    );
  }

  if (
    status === 404 ||
    name === "NotFoundError" ||
    rawMessage.includes("model_not_found") ||
    rawMessage.includes("model not found") ||
    rawMessage.includes("does not exist")
  ) {
    return new AiServiceError(
      "model_unavailable",
      "The configured Groq model is unavailable. Please verify GROQ_MODEL.",
      502,
    );
  }

  if (
    error instanceof APIConnectionError ||
    name === "APIConnectionError" ||
    rawMessage.includes("fetch failed") ||
    rawMessage.includes("network") ||
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "ECONNRESET" ||
    code === "EAI_AGAIN"
  ) {
    return new AiServiceError(
      "network_error",
      "Unable to reach the Groq AI service right now. Please try again shortly.",
      503,
    );
  }

  if ((status !== undefined && status >= 500) || name === "InternalServerError") {
    return new AiServiceError(
      "provider_error",
      "The Groq AI service is temporarily unavailable. Please try again shortly.",
      502,
    );
  }

  return new AiServiceError(
    "provider_error",
    "AI Help encountered an error while generating a response. Please try again.",
    502,
  );
}

export function logSanitizedAiError(
  scope: string,
  error: unknown,
  meta?: { model?: string; retryAfterSeconds?: number },
): void {
  const { name, status, code } = extractErrorDetails(error);
  // Never log API keys, headers, prompts, or user message content.
  console.error(`[${scope}]`, {
    name,
    status,
    code,
    ...(meta?.model ? { model: meta.model } : {}),
    ...(meta?.retryAfterSeconds !== undefined
      ? { retryAfterSeconds: meta.retryAfterSeconds }
      : {}),
  });
}

export interface StreamAiOptions {
  messages: readonly AiChatMessageInput[];
  signal?: AbortSignal;
  timeoutMs?: number;
  env?: Record<string, string | undefined>;
  clientFactory?: (apiKey: string) => GroqClientLike;
}

/**
 * Starts a server-side Groq streaming chat completion with ExplainIt's
 * protected system instructions, tight context window, output token cap,
 * and a single-hop fallback model on eligible HTTP 429 TPM errors.
 */
export async function createAiHelpStream({
  messages,
  signal,
  timeoutMs = GROQ_REQUEST_TIMEOUT_MS,
  env = process.env,
  clientFactory = createDefaultClient,
}: StreamAiOptions): Promise<ReadableStream<Uint8Array>> {
  const { apiKey, model, fallbackModel } = getGroqConfig(env);
  if (!apiKey) {
    throw new AiServiceError(
      "missing_api_key",
      "AI Help is not configured yet. Please add GROQ_API_KEY to your server environment.",
      503,
    );
  }

  const trimmedContext = trimConversationContext(messages);
  const groqMessages = mapMessagesToGroqMessages(trimmedContext);
  const client = clientFactory(apiKey);

  // At most one primary attempt plus one distinct fallback model (never loops).
  const candidateModels = fallbackModel ? [model, fallbackModel] : [model];

  const abortController = new AbortController();
  let timedOut = false;

  const onCallerAbort = () => {
    abortController.abort(signal?.reason);
  };

  if (signal?.aborted) {
    abortController.abort(signal.reason);
  } else {
    signal?.addEventListener("abort", onCallerAbort, { once: true });
  }

  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    abortController.abort(createTimeoutError());
  }, timeoutMs);

  const cleanup = () => {
    clearTimeout(timeoutHandle);
    signal?.removeEventListener("abort", onCallerAbort);
  };

  let completionStream: AsyncIterable<GroqStreamChunk> | null = null;
  let activeModel = model;

  for (let i = 0; i < candidateModels.length; i += 1) {
    const targetModel = candidateModels[i];
    const isFallbackAttempt = i > 0;
    const requestBody = buildGroqRequestBody(targetModel, groqMessages);

    try {
      completionStream = await client.chat.completions.create(requestBody, {
        signal: abortController.signal,
        timeout: timeoutMs,
      });
      activeModel = targetModel;
      console.info("[ai-help-groq]", {
        provider: "groq",
        model: activeModel,
        fallback: isFallbackAttempt,
        contextMessages: trimmedContext.length,
        maxCompletionTokens: GROQ_MAX_COMPLETION_TOKENS,
      });
      break;
    } catch (error) {
      const mapped = timedOut ? createTimeoutError() : mapProviderError(error);
      logSanitizedAiError("ai-help-groq-create", error, {
        model: targetModel,
        retryAfterSeconds: mapped.retryAfterSeconds,
      });

      const hasFallbackLeft = i < candidateModels.length - 1;
      if (!timedOut && hasFallbackLeft && isEligibleForFallback(error)) {
        continue;
      }

      cleanup();
      throw mapped;
    }
  }

  if (!completionStream) {
    cleanup();
    throw new AiServiceError(
      "provider_error",
      "AI Help encountered an error while generating a response. Please try again.",
      502,
    );
  }

  const streamToRead = completionStream;
  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let emittedAnyText = false;
      try {
        for await (const chunk of streamToRead) {
          const delta = chunk.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            emittedAnyText = true;
            controller.enqueue(encoder.encode(delta));
          }
        }

        if (!emittedAnyText) {
          controller.error(
            new AiServiceError(
              "empty_response",
              "The AI assistant returned an empty response. Please try again.",
              502,
            ),
          );
          return;
        }

        controller.close();
      } catch (error) {
        logSanitizedAiError("ai-help-groq-stream", error, { model: activeModel });
        if (timedOut) {
          controller.error(createTimeoutError());
          return;
        }

        const mapped = mapProviderError(error);
        if (
          emittedAnyText &&
          (mapped.code === "network_error" || mapped.code === "provider_error")
        ) {
          controller.error(
            new AiServiceError(
              "interrupted_stream",
              "The AI response stream was interrupted. Please try again.",
              502,
            ),
          );
          return;
        }

        controller.error(mapped);
      } finally {
        cleanup();
      }
    },
    cancel(reason) {
      cleanup();
      if (!abortController.signal.aborted) {
        abortController.abort(reason);
      }
    },
  });
}
