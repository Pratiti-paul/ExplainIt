import { createHash } from "node:crypto";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitStatus = "allowed" | "limited" | "unavailable";

export interface RateLimitResult {
  allowed: boolean;
  status: RateLimitStatus;
  remaining: number;
  retryAfterSeconds: number;
}

export const RATE_LIMIT_UNAVAILABLE_RETRY_AFTER_SECONDS = 30;
const RATE_LIMIT_TIMEOUT_MS = 5_000;

/**
 * Centralized rate-limit policies across ExplainIt.
 * All policies use distinct, namespaced Redis prefixes and sliding windows
 * backed by Upstash Redis so enforcement is shared across serverless instances.
 */
export const RATE_LIMIT_POLICIES = {
  aiHelpPerUser: {
    prefix: "explainit:rl:ai-help:user",
    limit: 20,
    window: "60 s",
    windowMs: 60_000,
    identifierType: "user",
  },
  loginPerIp: {
    prefix: "explainit:rl:login:ip",
    limit: 30,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
  loginPerEmail: {
    prefix: "explainit:rl:login:email",
    limit: 10,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "email",
  },
  registerPerIp: {
    prefix: "explainit:rl:register:ip",
    limit: 10,
    window: "1 h",
    windowMs: 60 * 60_000,
    identifierType: "ip",
  },
  forgotPasswordPerIp: {
    prefix: "explainit:rl:forgot:ip",
    limit: 10,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
  forgotPasswordPerEmail: {
    prefix: "explainit:rl:forgot:email",
    limit: 3,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "email",
  },
  resetPasswordPerIp: {
    prefix: "explainit:rl:reset:ip",
    limit: 10,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
  resendVerificationPerIp: {
    prefix: "explainit:rl:verify-resend:ip",
    limit: 10,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
  resendVerificationPerEmail: {
    prefix: "explainit:rl:verify-resend:email",
    limit: 3,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "email",
  },
  verifyEmailPerIp: {
    prefix: "explainit:rl:verify-email:ip",
    limit: 20,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
  demoLoginPerIp: {
    prefix: "explainit:rl:demo-login:ip",
    limit: 20,
    window: "15 m",
    windowMs: 15 * 60_000,
    identifierType: "ip",
  },
} as const;

export type RateLimitPolicyName = keyof typeof RATE_LIMIT_POLICIES;

export interface RateLimitBackendResponse {
  success: boolean;
  remaining: number;
  reset: number;
  reason?: string;
}

export interface RateLimitBackend {
  limit(
    policyName: RateLimitPolicyName,
    hashedIdentifier: string,
  ): Promise<RateLimitBackendResponse>;
}

interface UpstashConfig {
  url: string;
  token: string;
}

interface GlobalRateLimitCache {
  configKey: string;
  redis: Redis;
  limiters: Map<RateLimitPolicyName, Ratelimit>;
}

const globalForRateLimit = globalThis as unknown as {
  __explainitRateLimitCache?: GlobalRateLimitCache;
};

/**
 * Normalizes an email address prior to deterministic hashing.
 */
export function normalizeRateLimitEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Deterministically hashes an identifier (SHA-256 hex) so raw emails,
 * IP addresses, and user IDs are never stored as plain Redis keys.
 */
export function hashRateLimitIdentifier(
  value: string,
  identifierType: "email" | "ip" | "user",
): string {
  const normalized =
    identifierType === "email"
      ? normalizeRateLimitEmail(value)
      : identifierType === "ip"
        ? value.trim().toLowerCase() || "unknown"
        : value.trim();

  return createHash("sha256")
    .update(`${identifierType}:${normalized}`, "utf8")
    .digest("hex");
}

/**
 * Validates Upstash Redis REST credentials strictly on the server.
 * Returns null when missing or malformed (fail closed).
 */
export function readUpstashConfig(
  env: Record<string, string | undefined> = process.env,
): UpstashConfig | null {
  const url = env.UPSTASH_REDIS_REST_URL?.trim() ?? "";
  const token = env.UPSTASH_REDIS_REST_TOKEN?.trim() ?? "";

  if (!url || !token) {
    return null;
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") {
      return null;
    }
  } catch {
    return null;
  }

  return { url, token };
}

function getUpstashLimiter(
  policyName: RateLimitPolicyName,
  config: UpstashConfig,
): Ratelimit {
  const configKey = `${config.url}::${createHash("sha256").update(config.token).digest("hex")}`;
  let cache = globalForRateLimit.__explainitRateLimitCache;

  if (!cache || cache.configKey !== configKey) {
    const redis = new Redis({
      url: config.url,
      token: config.token,
      // Fail fast on outages instead of amplifying load with repeated retries.
      retry: false,
    });
    cache = {
      configKey,
      redis,
      limiters: new Map<RateLimitPolicyName, Ratelimit>(),
    };
    globalForRateLimit.__explainitRateLimitCache = cache;
  }

  let limiter = cache.limiters.get(policyName);
  if (!limiter) {
    const policy = RATE_LIMIT_POLICIES[policyName];
    limiter = new Ratelimit({
      redis: cache.redis,
      limiter: Ratelimit.slidingWindow(policy.limit, policy.window),
      prefix: policy.prefix,
      // Disable process-local caching so all decisions reflect shared Redis state.
      ephemeralCache: false,
      timeout: RATE_LIMIT_TIMEOUT_MS,
      analytics: false,
    });
    cache.limiters.set(policyName, limiter);
  }

  return limiter;
}

function unavailableResult(): RateLimitResult {
  return {
    allowed: false,
    status: "unavailable",
    remaining: 0,
    retryAfterSeconds: RATE_LIMIT_UNAVAILABLE_RETRY_AFTER_SECONDS,
  };
}

function logOperationalError(
  policyName: RateLimitPolicyName,
  reason: "missing_or_invalid_config" | "timeout" | "redis_error",
  error?: unknown,
) {
  console.error("[rate-limit]", {
    policy: policyName,
    reason,
    errorName: error instanceof Error ? error.name : undefined,
  });
}

/**
 * Evaluates a distributed rate limit policy backed by Upstash Redis.
 *
 * Security guarantees:
 * - Never stores raw emails, IPs, or user IDs in Redis keys.
 * - Never disables rate limiting or falls back to in-memory state on errors.
 * - Fails closed (`status: "unavailable"`) when configuration is missing/invalid,
 *   when Upstash times out, or when Redis evaluation fails.
 */
export async function checkRateLimit(
  policyName: RateLimitPolicyName,
  identifier: string,
  options?: {
    backend?: RateLimitBackend;
    env?: Record<string, string | undefined>;
    now?: number;
  },
): Promise<RateLimitResult> {
  const policy = RATE_LIMIT_POLICIES[policyName];
  const hashedIdentifier = hashRateLimitIdentifier(
    identifier,
    policy.identifierType,
  );
  const now = options?.now ?? Date.now();

  let response: RateLimitBackendResponse;

  if (options?.backend) {
    try {
      response = await options.backend.limit(policyName, hashedIdentifier);
    } catch (error) {
      logOperationalError(policyName, "redis_error", error);
      return unavailableResult();
    }
  } else {
    const config = readUpstashConfig(options?.env);
    if (!config) {
      logOperationalError(policyName, "missing_or_invalid_config");
      return unavailableResult();
    }

    try {
      const limiter = getUpstashLimiter(policyName, config);
      response = await limiter.limit(hashedIdentifier);
    } catch (error) {
      logOperationalError(policyName, "redis_error", error);
      return unavailableResult();
    }
  }

  // Upstash defaults to failing open on timeout (success: true, reason: "timeout").
  // Override explicitly so outages fail closed instead of bypassing limits.
  if (response.reason === "timeout") {
    logOperationalError(policyName, "timeout");
    return unavailableResult();
  }

  const retryAfterSeconds = Math.max(
    1,
    Math.ceil((response.reset - now) / 1000),
  );

  if (!response.success) {
    return {
      allowed: false,
      status: "limited",
      remaining: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    status: "allowed",
    remaining: Math.max(0, response.remaining),
    retryAfterSeconds,
  };
}

export function extractClientIp(headersLike: Headers): string {
  const forwardedFor = headersLike.get("x-forwarded-for");
  if (forwardedFor) {
    const first = forwardedFor.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headersLike.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
