import { checkEmailReadiness, type EmailReadinessReport } from "./email.ts";

export type EnvCheckStatus = "configured" | "missing" | "invalid";

export interface AuthReadinessReport {
  database: {
    databaseUrl: EnvCheckStatus;
    directUrl: EnvCheckStatus;
    ready: boolean;
  };
  auth: {
    nextAuthUrl: EnvCheckStatus;
    nextAuthSecret: EnvCheckStatus;
    ready: boolean;
  };
  rateLimit: {
    upstashUrl: EnvCheckStatus;
    upstashToken: EnvCheckStatus;
    ready: boolean;
  };
  email: EmailReadinessReport & {
    ready: boolean;
  };
  readyForLogin: boolean;
  readyForFullAuth: boolean;
}

function checkUrl(
  raw: string | undefined,
  allowedProtocols: readonly string[],
): EnvCheckStatus {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) return "missing";
  try {
    const parsed = new URL(trimmed);
    return allowedProtocols.includes(parsed.protocol) ? "configured" : "invalid";
  } catch {
    return "invalid";
  }
}

/**
 * Produces a strictly sanitized readiness summary for all authentication
 * dependencies. Never returns, logs, or exposes environment variable values.
 */
export function checkAuthReadiness(
  env: Record<string, string | undefined> = process.env,
): AuthReadinessReport {
  const databaseUrl = checkUrl(env.DATABASE_URL, ["postgres:", "postgresql:"]);
  const directUrl = checkUrl(env.DIRECT_URL, ["postgres:", "postgresql:"]);

  const nextAuthUrl = checkUrl(env.NEXTAUTH_URL, ["http:", "https:"]);
  const secretRaw = env.NEXTAUTH_SECRET?.trim() ?? "";
  const nextAuthSecret: EnvCheckStatus = !secretRaw
    ? "missing"
    : secretRaw.length >= 32
      ? "configured"
      : "invalid";

  const upstashUrl = checkUrl(env.UPSTASH_REDIS_REST_URL, ["https:"]);
  const upstashToken: EnvCheckStatus = env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ? "configured"
    : "missing";

  const emailReport = checkEmailReadiness(env);

  const databaseReady =
    databaseUrl === "configured" && directUrl === "configured";
  const authReady =
    nextAuthUrl === "configured" && nextAuthSecret === "configured";
  const rateLimitReady =
    upstashUrl === "configured" && upstashToken === "configured";
  const emailReady = emailReport.status === "configured";

  return {
    database: { databaseUrl, directUrl, ready: databaseReady },
    auth: { nextAuthUrl, nextAuthSecret, ready: authReady },
    rateLimit: { upstashUrl, upstashToken, ready: rateLimitReady },
    email: { ...emailReport, ready: emailReady },
    readyForLogin: databaseReady && authReady && rateLimitReady,
    readyForFullAuth: databaseReady && authReady && rateLimitReady && emailReady,
  };
}
