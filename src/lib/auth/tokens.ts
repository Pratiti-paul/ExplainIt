import crypto from "node:crypto";

export const PASSWORD_RESET_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const EMAIL_VERIFICATION_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface GeneratedToken {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
}

export type GeneratedResetToken = GeneratedToken;

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken, "utf8").digest("hex");
}

function generateSecureToken(ttlMs: number): GeneratedToken {
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlMs);
  return { rawToken, tokenHash, expiresAt };
}

export function generatePasswordResetToken(
  ttlMs: number = PASSWORD_RESET_TOKEN_TTL_MS,
): GeneratedResetToken {
  return generateSecureToken(ttlMs);
}

export function generateEmailVerificationToken(
  ttlMs: number = EMAIL_VERIFICATION_TOKEN_TTL_MS,
): GeneratedToken {
  return generateSecureToken(ttlMs);
}

export function isTokenExpired(expiresAt: Date, now: Date = new Date()): boolean {
  return expiresAt.getTime() <= now.getTime();
}

export function safeCompareHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}
