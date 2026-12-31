import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hashPassword,
  verifyAgainstDummyHash,
  verifyPassword,
} from "../src/lib/auth/password.ts";
import {
  checkRateLimit,
  extractClientIp,
  RATE_LIMIT_POLICIES,
  type RateLimitBackend,
} from "../src/lib/auth/rate-limit.ts";
import { getSafeCallbackUrl } from "../src/lib/auth/redirect.ts";
import {
  generatePasswordResetToken,
  hashToken,
  isTokenExpired,
  safeCompareHex,
} from "../src/lib/auth/tokens.ts";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "../src/lib/auth/validation.ts";
import { authEmailService, isSmtpConfigured } from "../src/lib/auth/email.ts";

describe("auth validation schemas", () => {
  it("accepts and normalizes valid signup input", () => {
    const result = signupSchema.safeParse({
      name: "  Ada Lovelace  ",
      username: "  Ada_Lovelace  ",
      email: "  ADA@Example.COM ",
      password: "StrongPassword!123",
      confirmPassword: "StrongPassword!123",
      acceptTerms: true,
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.name, "Ada Lovelace");
      assert.equal(result.data.username, "ada_lovelace");
      assert.equal(result.data.email, "ada@example.com");
    }
  });

  it("rejects weak password, invalid username, invalid email, and unaccepted terms", () => {
    const result = signupSchema.safeParse({
      name: "A",
      username: "_bad_start",
      email: "not-an-email",
      password: "weak",
      confirmPassword: "weak",
      acceptTerms: false,
    });

    assert.equal(result.success, false);
    if (!result.success) {
      const errors = result.error.flatten().fieldErrors;
      assert.ok(errors.name?.length);
      assert.ok(errors.username?.length);
      assert.ok(errors.email?.length);
      assert.ok(errors.password?.length);
      assert.ok(errors.acceptTerms?.length);
    }
  });

  it("rejects mismatched password confirmation", () => {
    const result = signupSchema.safeParse({
      name: "Ada Lovelace",
      username: "ada_lovelace",
      email: "ada@example.com",
      password: "StrongPassword!123",
      confirmPassword: "DifferentPassword!123",
      acceptTerms: true,
    });

    assert.equal(result.success, false);
    if (!result.success) {
      assert.ok(result.error.flatten().fieldErrors.confirmPassword?.length);
    }
  });

  it("validates login schema and defaults rememberMe to false", () => {
    const result = loginSchema.safeParse({
      email: "USER@Example.com",
      password: "Password!123",
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.email, "user@example.com");
      assert.equal(result.data.rememberMe, false);
    }
  });

  it("validates forgot-password and reset-password schemas", () => {
    assert.equal(
      forgotPasswordSchema.safeParse({ email: "invalid" }).success,
      false,
    );
    assert.equal(
      forgotPasswordSchema.safeParse({ email: "learner@example.com" }).success,
      true,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: "short",
        password: "StrongPassword!123",
        confirmPassword: "StrongPassword!123",
      }).success,
      false,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: "a".repeat(32),
        password: "StrongPassword!123",
        confirmPassword: "MismatchPassword!123",
      }).success,
      false,
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        token: "a".repeat(32),
        password: "StrongPassword!123",
        confirmPassword: "StrongPassword!123",
      }).success,
      true,
    );
  });
});

describe("password hashing", () => {
  it("hashes with bcrypt cost 12 and verifies correctly", async () => {
    const plain = "EditorialScholar!2026";
    const hash = await hashPassword(plain);

    assert.notEqual(hash, plain);
    assert.match(hash, /^\$2[aby]\$12\$/);
    assert.equal(await verifyPassword(plain, hash), true);
    assert.equal(await verifyPassword("WrongPassword!2026", hash), false);
    await verifyAgainstDummyHash("non-existent-user-password");
  });
});

describe("password reset tokens", () => {
  it("generates unique high-entropy tokens and stores only SHA-256 hash", () => {
    const first = generatePasswordResetToken(60_000);
    const second = generatePasswordResetToken(60_000);

    assert.notEqual(first.rawToken, second.rawToken);
    assert.notEqual(first.rawToken, first.tokenHash);
    assert.equal(first.tokenHash.length, 64);
    assert.equal(hashToken(first.rawToken), first.tokenHash);
    assert.equal(safeCompareHex(first.tokenHash, hashToken(first.rawToken)), true);
    assert.equal(safeCompareHex(first.tokenHash, second.tokenHash), false);
    assert.equal(isTokenExpired(first.expiresAt), false);
    assert.equal(isTokenExpired(new Date(Date.now() - 1_000)), true);
  });
});

describe("rate limiting", () => {
  it("blocks requests exceeding the limit and returns Retry-After", async () => {
    const start = 1_700_000_000_000;
    const counts = new Map<string, number>();
    const backend: RateLimitBackend = {
      async limit(policyName, hashedId) {
        const key = `${policyName}:${hashedId}`;
        const next = (counts.get(key) ?? 0) + 1;
        counts.set(key, next);
        const policy = RATE_LIMIT_POLICIES[policyName];
        return {
          success: next <= policy.limit,
          remaining: Math.max(0, policy.limit - next),
          reset: start + policy.windowMs,
        };
      },
    };

    for (let i = 0; i < RATE_LIMIT_POLICIES.forgotPasswordPerEmail.limit; i += 1) {
      const res = await checkRateLimit(
        "forgotPasswordPerEmail",
        "student@example.com",
        { backend, now: start },
      );
      assert.equal(res.allowed, true);
      assert.equal(res.status, "allowed");
    }

    const blocked = await checkRateLimit(
      "forgotPasswordPerEmail",
      "student@example.com",
      { backend, now: start },
    );
    assert.equal(blocked.allowed, false);
    assert.equal(blocked.status, "limited");
    assert.equal(blocked.remaining, 0);
    assert.ok(blocked.retryAfterSeconds > 0);
  });

  it("extracts client IP safely from proxy headers", () => {
    const forwarded = new Headers({ "x-forwarded-for": "203.0.113.10, 10.0.0.1" });
    const real = new Headers({ "x-real-ip": "198.51.100.7" });
    const empty = new Headers();

    assert.equal(extractClientIp(forwarded), "203.0.113.10");
    assert.equal(extractClientIp(real), "198.51.100.7");
    assert.equal(extractClientIp(empty), "unknown");
  });
});

describe("safe redirect sanitization", () => {
  it("allows safe internal routes and blocks open redirects and auth loops", () => {
    assert.equal(getSafeCallbackUrl("/dashboard"), "/dashboard");
    assert.equal(
      getSafeCallbackUrl("/dashboard?view=overview"),
      "/dashboard?view=overview",
    );
    assert.equal(getSafeCallbackUrl("https://evil.example/steal"), "/dashboard");
    assert.equal(getSafeCallbackUrl("//evil.example"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/\\evil.example"), "/dashboard");
    assert.equal(getSafeCallbackUrl("javascript:alert(1)"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/login"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/signup"), "/dashboard");
    assert.equal(getSafeCallbackUrl("/reset-password?token=abc"), "/dashboard");
    assert.equal(getSafeCallbackUrl(undefined), "/dashboard");
  });
});

describe("SMTP email delivery service", () => {
  it("reports smtp_not_configured instead of pretending delivery succeeded", async () => {
    const prevHost = process.env.SMTP_HOST;
    const prevUser = process.env.SMTP_USER;
    const prevPass = process.env.SMTP_PASSWORD;
    const prevFrom = process.env.SMTP_FROM;

    delete process.env.SMTP_HOST;
    delete process.env.SMTP_USER;
    delete process.env.SMTP_PASSWORD;
    delete process.env.SMTP_FROM;

    try {
      assert.equal(isSmtpConfigured(), false);
      const result = await authEmailService.sendPasswordResetEmail({
        to: "learner@example.com",
        name: "Learner",
        resetUrl: "http://localhost:3000/reset-password?token=example",
        expiresInMinutes: 30,
      });
      assert.deepEqual(result, {
        delivered: false,
        reason: "smtp_not_configured",
      });
    } finally {
      if (prevHost !== undefined) process.env.SMTP_HOST = prevHost;
      if (prevUser !== undefined) process.env.SMTP_USER = prevUser;
      if (prevPass !== undefined) process.env.SMTP_PASSWORD = prevPass;
      if (prevFrom !== undefined) process.env.SMTP_FROM = prevFrom;
    }
  });
});
