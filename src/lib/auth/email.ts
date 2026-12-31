import { createHash } from "node:crypto";
import { Resend } from "resend";
import {
  buildPasswordResetEmailTemplate,
  buildVerificationEmailTemplate,
  buildVerificationSuccessEmailTemplate,
} from "./email-templates.ts";

export interface VerificationEmailPayload {
  to: string;
  name: string;
  verifyUrl: string;
  expiresInMinutes: number;
}

export interface PasswordResetEmailPayload {
  to: string;
  name: string;
  resetUrl: string;
  expiresInMinutes: number;
}

export interface VerificationSuccessEmailPayload {
  to: string;
  name: string;
  loginUrl: string;
}

export type EmailDeliveryResult =
  | { delivered: true }
  | { delivered: false; reason: "email_not_configured" | "delivery_failed" };

export interface ResendEmailPayload {
  from: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface ResendClientLike {
  emails: {
    send(payload: ResendEmailPayload): Promise<{
      data: { id: string } | null;
      error: { name?: string; message?: string } | null;
    }>;
  };
}

export interface EmailSendOptions {
  client?: ResendClientLike;
  env?: Record<string, string | undefined>;
}

export interface ResendConfig {
  apiKey: string;
  from: string;
  appUrl: string;
}

export type EmailReadinessStatus =
  | "configured"
  | "missing_config"
  | "invalid_config";

export interface EmailReadinessReport {
  status: EmailReadinessStatus;
  resendApiKey: "configured" | "missing" | "invalid";
  emailFrom: "configured" | "missing" | "invalid";
  appUrl: "configured" | "fallback" | "invalid";
}

interface GlobalResendCache {
  keyHash: string;
  client: Resend;
}

const SIMPLE_EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const DISPLAY_EMAIL_PATTERN = /^[^<>]+<\s*([^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)\s*>$/;

const globalForResend = globalThis as unknown as {
  __explainitResendClient?: GlobalResendCache;
};

/**
 * Validates that a sender address matches either `user@domain.tld` or
 * `Display Name <user@domain.tld>`.
 */
export function isValidEmailFrom(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return SIMPLE_EMAIL_PATTERN.test(trimmed) || DISPLAY_EMAIL_PATTERN.test(trimmed);
}

/**
 * Checks whether a URL string is a valid http(s) origin URL.
 */
function parseHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString().replace(/\/+$/, "");
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Resolves the canonical application base URL for email action links.
 * Rejects non-http(s) URLs and strips trailing slashes.
 */
export function getAppBaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const explicitAppUrl = env.APP_URL?.trim();
  if (explicitAppUrl) {
    const parsed = parseHttpUrl(explicitAppUrl);
    if (parsed) return parsed;
  }

  const nextAuthUrl = env.NEXTAUTH_URL?.trim();
  if (nextAuthUrl) {
    const parsed = parseHttpUrl(nextAuthUrl);
    if (parsed) return parsed;
  }

  return "http://localhost:3000";
}

/**
 * Returns a strictly sanitized readiness report for the Resend email provider
 * without exposing API keys, sender addresses, or URLs.
 */
export function checkEmailReadiness(
  env: Record<string, string | undefined> = process.env,
): EmailReadinessReport {
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const from = env.EMAIL_FROM?.trim() ?? "";
  const explicitAppUrl = env.APP_URL?.trim() ?? "";

  const resendApiKey: EmailReadinessReport["resendApiKey"] = !apiKey
    ? "missing"
    : apiKey.startsWith("re_") && apiKey.length >= 10
      ? "configured"
      : "invalid";

  const emailFrom: EmailReadinessReport["emailFrom"] = !from
    ? "missing"
    : isValidEmailFrom(from)
      ? "configured"
      : "invalid";

  const appUrl: EmailReadinessReport["appUrl"] = !explicitAppUrl
    ? "fallback"
    : parseHttpUrl(explicitAppUrl)
      ? "configured"
      : "invalid";

  const hasMissing = resendApiKey === "missing" || emailFrom === "missing";
  const hasInvalid =
    resendApiKey === "invalid" ||
    emailFrom === "invalid" ||
    appUrl === "invalid";

  const status: EmailReadinessStatus = hasInvalid
    ? "invalid_config"
    : hasMissing
      ? "missing_config"
      : "configured";

  return { status, resendApiKey, emailFrom, appUrl };
}

/**
 * Validates server-side Resend email provider configuration.
 * Returns null when required credentials are missing or invalid.
 */
export function readResendConfig(
  env: Record<string, string | undefined> = process.env,
): ResendConfig | null {
  const readiness = checkEmailReadiness(env);
  if (readiness.status !== "configured") {
    return null;
  }

  return {
    apiKey: env.RESEND_API_KEY!.trim(),
    from: env.EMAIL_FROM!.trim(),
    appUrl: getAppBaseUrl(env),
  };
}

export function isEmailConfigured(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return readResendConfig(env) !== null;
}

function getResendClient(apiKey: string): Resend {
  const keyHash = createHash("sha256").update(apiKey, "utf8").digest("hex");
  const existing = globalForResend.__explainitResendClient;
  if (existing && existing.keyHash === keyHash) {
    return existing.client;
  }

  const client = new Resend(apiKey);
  globalForResend.__explainitResendClient = { keyHash, client };
  return client;
}

function logSanitizedEmailError(
  template: "verification" | "password_reset" | "verification_success",
  reason: "email_not_configured" | "invalid_config" | "delivery_failed",
  error?: unknown,
) {
  console.error("[auth-email]", {
    provider: "resend",
    template,
    reason,
    errorName:
      error && typeof error === "object" && "name" in error
        ? String(error.name)
        : undefined,
  });
}

async function sendWithResend(
  template: "verification" | "password_reset" | "verification_success",
  message: { to: string; subject: string; text: string; html: string },
  options?: EmailSendOptions,
): Promise<EmailDeliveryResult> {
  const readiness = checkEmailReadiness(options?.env);

  if (readiness.status !== "configured") {
    logSanitizedEmailError(
      template,
      readiness.status === "invalid_config"
        ? "invalid_config"
        : "email_not_configured",
    );
    return { delivered: false, reason: "email_not_configured" };
  }

  const config = readResendConfig(options?.env)!;
  const client = options?.client ?? getResendClient(config.apiKey);

  try {
    const { data, error } = await client.emails.send({
      from: config.from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
    });

    if (error || !data?.id) {
      logSanitizedEmailError(template, "delivery_failed", error);
      return { delivered: false, reason: "delivery_failed" };
    }

    return { delivered: true };
  } catch (error) {
    logSanitizedEmailError(template, "delivery_failed", error);
    return { delivered: false, reason: "delivery_failed" };
  }
}

export const authEmailService = {
  async sendVerificationEmail(
    payload: VerificationEmailPayload,
    options?: EmailSendOptions,
  ): Promise<EmailDeliveryResult> {
    const rendered = buildVerificationEmailTemplate({
      name: payload.name,
      verifyUrl: payload.verifyUrl,
      expiresInMinutes: payload.expiresInMinutes,
    });
    return sendWithResend(
      "verification",
      {
        to: payload.to,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      },
      options,
    );
  },

  async sendPasswordResetEmail(
    payload: PasswordResetEmailPayload,
    options?: EmailSendOptions,
  ): Promise<EmailDeliveryResult> {
    const rendered = buildPasswordResetEmailTemplate({
      name: payload.name,
      resetUrl: payload.resetUrl,
      expiresInMinutes: payload.expiresInMinutes,
    });
    return sendWithResend(
      "password_reset",
      {
        to: payload.to,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      },
      options,
    );
  },

  async sendVerificationSuccessEmail(
    payload: VerificationSuccessEmailPayload,
    options?: EmailSendOptions,
  ): Promise<EmailDeliveryResult> {
    const rendered = buildVerificationSuccessEmailTemplate({
      name: payload.name,
      loginUrl: payload.loginUrl,
    });
    return sendWithResend(
      "verification_success",
      {
        to: payload.to,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
      },
      options,
    );
  },
};
