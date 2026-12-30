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

export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const GROQ_REQUEST_TIMEOUT_MS = 30_000;

export type AiProviderErrorCode =
  | "missing_api_key"
  | "auth_error"
  | "permission_denied"
  | "rate_limit"
  | "model_unavailable"
  | "timeout"
  | "network_error"
  | "empty_response"
  | "interrupted_stream"
  | "provider_error";

export class AiServiceError extends Error {
  readonly code: AiProviderErrorCode;
  readonly httpStatus: number;

  constructor(code: AiProviderErrorCode, message: string, httpStatus: number) {
    super(message);
    this.name = "AiServiceError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export interface GroqChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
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
        body: {
          model: string;
          messages: GroqChatMessage[];
          stream: true;
        },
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
} {
  const apiKey = env.GROQ_API_KEY?.trim() || null;
  const model = env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
  return { apiKey, model };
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
      role: message.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: message.content,
    })),
  ];
}

function createDefaultClient(apiKey: string): GroqClientLike {
  return new Groq({
    apiKey,
    timeout: GROQ_REQUEST_TIMEOUT_MS,
    maxRetries: 0,
  });
}

function extractErrorDetails(error: unknown): {
  name: string;
  status: number | undefined;
  code: string | undefined;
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
  const rawMessage = error instanceof Error ? error.message.toLowerCase() : "";
  return { name, status, code, rawMessage };
}

function createTimeoutError(): AiServiceError {
  return new AiServiceError(
    "timeout",
    "The AI assistant took too long to respond. Please try again.",
    504,
  );
}

/**
 * Maps Groq SDK/API errors to safe, user-facing AiServiceError instances
 * without ever leaking API keys, raw provider payloads, or stack traces.
 */
export function mapProviderError(error: unknown): AiServiceError {
  if (error instanceof AiServiceError) return error;

  const { name, status, code, rawMessage } = extractErrorDetails(error);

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
    return new AiServiceError(
      "rate_limit",
      "AI Help is temporarily rate-limited or out of quota. Please wait a moment and try again.",
      429,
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

export function logSanitizedAiError(scope: string, error: unknown): void {
  const { name, status, code } = extractErrorDetails(error);
  // Never log API keys, headers, prompts, or user message content.
  console.error(`[${scope}]`, { name, status, code });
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
 * protected system instructions and returns a UTF-8 ReadableStream of text chunks.
 */
export async function createAiHelpStream({
  messages,
  signal,
  timeoutMs = GROQ_REQUEST_TIMEOUT_MS,
  env = process.env,
  clientFactory = createDefaultClient,
}: StreamAiOptions): Promise<ReadableStream<Uint8Array>> {
  const { apiKey, model } = getGroqConfig(env);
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

  let completionStream: AsyncIterable<GroqStreamChunk>;
  try {
    completionStream = await client.chat.completions.create(
      {
        model,
        messages: groqMessages,
        stream: true,
      },
      {
        signal: abortController.signal,
        timeout: timeoutMs,
      },
    );
  } catch (error) {
    cleanup();
    logSanitizedAiError("ai-help-groq-create", error);
    if (timedOut) {
      throw createTimeoutError();
    }
    throw mapProviderError(error);
  }

  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let emittedAnyText = false;
      try {
        for await (const chunk of completionStream) {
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
        logSanitizedAiError("ai-help-groq-stream", error);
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
