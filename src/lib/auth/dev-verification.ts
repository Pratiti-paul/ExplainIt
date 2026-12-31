import { createHmac, timingSafeEqual } from "node:crypto";

export const DEV_VERIFY_COOKIE_NAME = "explainit_dev_verify";
export const DEV_VERIFY_COOKIE_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const DEV_VERIFICATION_DISABLED_MESSAGE =
  "Development verification is not available.";

/**
 * Strictly checks the server runtime NODE_ENV.
 * Returns true ONLY for exact `"development"` — fails closed in production,
 * test, staging, or any missing/unexpected environment.
 */
export function isDevelopmentVerificationEnabled(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): boolean {
  return nodeEnv === "development";
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret)
    .update(`dev_email_verify:${payload}`, "utf8")
    .digest("base64url");
}

/**
 * Creates a short-lived HMAC-SHA256-signed pending-verification cookie value
 * bound to a single newly registered user ID. This is NOT a login session.
 */
export function createDevVerifyCookieValue(
  userId: string,
  secret: string,
  nowMs: number = Date.now(),
  ttlMs: number = DEV_VERIFY_COOKIE_TTL_MS,
): string {
  const expiresAt = nowMs + ttlMs;
  const payload = `${userId}.${expiresAt}`;
  const sig = signPayload(payload, secret);
  return `${payload}.${sig}`;
}

/**
 * Verifies an HMAC-SHA256-signed pending-verification cookie value.
 * Returns null if missing, malformed, expired, or tampered with.
 */
export function verifyDevVerifyCookieValue(
  rawCookie: string | undefined,
  secret: string,
  nowMs: number = Date.now(),
): { userId: string } | null {
  if (!rawCookie || !secret.trim()) return null;

  const parts = rawCookie.split(".");
  if (parts.length !== 3) return null;

  const [userId, expiresStr, providedSig] = parts;
  if (!userId || !/^\d+$/.test(expiresStr) || !providedSig) return null;

  const expiresAt = Number(expiresStr);
  if (!Number.isSafeInteger(expiresAt) || expiresAt <= nowMs) return null;

  const expectedSig = signPayload(`${userId}.${expiresStr}`, secret);
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  const providedBuf = Buffer.from(providedSig, "utf8");
  if (expectedBuf.length !== providedBuf.length) return null;
  if (!timingSafeEqual(expectedBuf, providedBuf)) return null;

  return { userId };
}

export interface DevVerifyUserRecord {
  id: string;
  emailVerified: Date | null;
  passwordHash: string;
}

export interface DevVerifyResult {
  success: boolean;
  alreadyVerified?: boolean;
  message: string;
}

/**
 * Core server-side development verification logic (injectable for tests).
 *
 * Security invariants:
 * - Hard-gated on `nodeEnv === "development"`.
 * - Never trusts client-supplied `userId`, `role`, or `nodeEnv`.
 * - Proves account ownership via either the server-signed pending cookie or
 *   email + password verification.
 * - Updates ONLY `emailVerified` and clears outstanding verification tokens.
 */
export async function executeDevelopmentVerification({
  nodeEnv,
  cookieUserId,
  credentials,
  findUserById,
  findUserByEmail,
  verifyPasswordFn,
  verifyDummyPasswordFn,
  markUserVerified,
  now = new Date(),
}: {
  nodeEnv: string | undefined;
  cookieUserId: string | null;
  credentials?: { email: string; password: string } | null;
  findUserById: (id: string) => Promise<DevVerifyUserRecord | null>;
  findUserByEmail: (email: string) => Promise<DevVerifyUserRecord | null>;
  verifyPasswordFn: (password: string, hash: string) => Promise<boolean>;
  verifyDummyPasswordFn: (password: string) => Promise<void>;
  markUserVerified: (id: string, verifiedAt: Date) => Promise<void>;
  now?: Date;
}): Promise<DevVerifyResult> {
  if (!isDevelopmentVerificationEnabled(nodeEnv)) {
    return {
      success: false,
      message: DEV_VERIFICATION_DISABLED_MESSAGE,
    };
  }

  let target: DevVerifyUserRecord | null = null;

  if (cookieUserId) {
    target = await findUserById(cookieUserId);
    if (!target) {
      return {
        success: false,
        message: "Pending test account could not be found. Enter your email and password below.",
      };
    }
  } else if (credentials) {
    const normalizedEmail = credentials.email.trim().toLowerCase();
    target = await findUserByEmail(normalizedEmail);
    if (!target) {
      await verifyDummyPasswordFn(credentials.password);
      return {
        success: false,
        message: "Invalid email address or password.",
      };
    }

    const passwordMatches = await verifyPasswordFn(
      credentials.password,
      target.passwordHash,
    );
    if (!passwordMatches) {
      return {
        success: false,
        message: "Invalid email address or password.",
      };
    }
  } else {
    return {
      success: false,
      message: "Enter the email and password of the test account you want to verify.",
    };
  }

  if (target.emailVerified !== null) {
    return {
      success: true,
      alreadyVerified: true,
      message: "This account is already verified. You can log in now.",
    };
  }

  await markUserVerified(target.id, now);
  return {
    success: true,
    message: "Test account verified locally. Please log in to continue.",
  };
}
