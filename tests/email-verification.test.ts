import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  authEmailService,
  getAppBaseUrl,
  isEmailConfigured,
  readResendConfig,
  type ResendClientLike,
  type ResendEmailPayload,
} from "../src/lib/auth/email.ts";
import {
  buildPasswordResetEmailTemplate,
  buildVerificationEmailTemplate,
  buildVerificationSuccessEmailTemplate,
} from "../src/lib/auth/email-templates.ts";
import {
  checkRateLimit,
  RATE_LIMIT_POLICIES,
  type RateLimitBackend,
} from "../src/lib/auth/rate-limit.ts";
import {
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
  generateEmailVerificationToken,
  hashToken,
  isTokenExpired,
} from "../src/lib/auth/tokens.ts";
import {
  consumeEmailVerificationToken,
  issueEmailVerificationToken,
  type VerificationPrismaLike,
} from "../src/lib/auth/verification.ts";

interface FakeTokenRow {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

function createFakeVerificationPrisma(
  initialUsers: Array<{ id: string; email: string; name: string; emailVerified: Date | null }>,
) {
  const users = initialUsers.map((u) => ({ ...u }));
  const tokens: FakeTokenRow[] = [];
  let seq = 0;

  const prisma: VerificationPrismaLike = {
    async $transaction(fn) {
      return fn({
        emailVerificationToken: {
          async findUnique({ where }) {
            const match = tokens.find((t) => t.tokenHash === where.tokenHash);
            return match
              ? {
                  id: match.id,
                  userId: match.userId,
                  expiresAt: match.expiresAt,
                  usedAt: match.usedAt,
                }
              : null;
          },
          async updateMany({ where, data }) {
            let count = 0;
            for (const row of tokens) {
              if (
                row.id === where.id &&
                row.usedAt === null &&
                row.expiresAt.getTime() > where.expiresAt.gt.getTime()
              ) {
                row.usedAt = data.usedAt;
                count += 1;
              }
            }
            return { count };
          },
          async deleteMany({ where }) {
            let removed = 0;
            for (let i = tokens.length - 1; i >= 0; i -= 1) {
              const row = tokens[i];
              const matchesUser = row.userId === where.userId;
              const matchesNot = where.id?.not ? row.id !== where.id.not : true;
              if (matchesUser && matchesNot) {
                tokens.splice(i, 1);
                removed += 1;
              }
            }
            return { count: removed };
          },
          async create({ data }) {
            seq += 1;
            const created: FakeTokenRow = {
              id: `tok-${seq}`,
              userId: data.userId,
              tokenHash: data.tokenHash,
              expiresAt: data.expiresAt,
              usedAt: null,
            };
            tokens.push(created);
            return created;
          },
        },
        user: {
          async update({ where, data }) {
            const user = users.find((u) => u.id === where.id);
            if (!user) throw new Error("User not found");
            user.emailVerified = data.emailVerified;
            return { id: user.id, email: user.email, name: user.name };
          },
        },
      });
    },
  };

  return { prisma, users, tokens };
}

describe("Resend email provider and branded templates", () => {
  it("validates RESEND_API_KEY, EMAIL_FROM, and APP_URL safely", () => {
    assert.equal(readResendConfig({}), null);
    assert.equal(isEmailConfigured({ RESEND_API_KEY: "re_test" }), false);
    assert.equal(isEmailConfigured({ EMAIL_FROM: "noreply@example.com" }), false);

    const validEnv = {
      RESEND_API_KEY: "re_test_key",
      EMAIL_FROM: "ExplainIt <noreply@explainit.example>",
      APP_URL: "https://explainit.example///",
    };
    assert.equal(isEmailConfigured(validEnv), true);
    assert.deepEqual(readResendConfig(validEnv), {
      apiKey: "re_test_key",
      from: "ExplainIt <noreply@explainit.example>",
      appUrl: "https://explainit.example",
    });

    assert.equal(getAppBaseUrl({ APP_URL: "javascript:alert(1)" }), "http://localhost:3000");
    assert.equal(
      getAppBaseUrl({ NEXTAUTH_URL: "https://auth.explainit.example/" }),
      "https://auth.explainit.example",
    );
  });

  it("renders HTML-escaped Editorial Scholar email templates", () => {
    const verify = buildVerificationEmailTemplate({
      name: `<script>alert(1)</script>`,
      verifyUrl: "https://explainit.example/api/auth/verify-email?token=abc&x=1",
      expiresInMinutes: 30,
    });
    assert.ok(verify.subject.includes("Verify"));
    assert.ok(verify.html.includes("#542437"));
    assert.ok(verify.html.includes("&lt;script&gt;"));
    assert.equal(verify.html.includes("<script>"), false);

    const reset = buildPasswordResetEmailTemplate({
      name: "Ada",
      resetUrl: "https://explainit.example/reset-password?token=xyz",
      expiresInMinutes: 30,
    });
    assert.ok(reset.subject.includes("Reset"));
    assert.ok(reset.html.includes("#FFFAF8"));

    const success = buildVerificationSuccessEmailTemplate({
      name: "Ada",
      loginUrl: "https://explainit.example/login?verified=1",
    });
    assert.ok(success.subject.includes("verified"));
    assert.ok(success.html.includes("Log In to ExplainIt"));
  });

  it("sends verification, password reset, and confirmation emails via mocked Resend", async () => {
    const sent: ResendEmailPayload[] = [];
    const mockClient: ResendClientLike = {
      emails: {
        async send(payload) {
          sent.push(payload);
          return { data: { id: `msg-${sent.length}` }, error: null };
        },
      },
    };
    const env = {
      RESEND_API_KEY: "re_mock_test_key",
      EMAIL_FROM: "ExplainIt <noreply@explainit.example>",
    };

    const r1 = await authEmailService.sendVerificationEmail(
      {
        to: "student@example.com",
        name: "Ada",
        verifyUrl: "https://explainit.example/api/auth/verify-email?token=tok1",
        expiresInMinutes: 30,
      },
      { client: mockClient, env },
    );
    const r2 = await authEmailService.sendPasswordResetEmail(
      {
        to: "student@example.com",
        name: "Ada",
        resetUrl: "https://explainit.example/reset-password?token=tok2",
        expiresInMinutes: 30,
      },
      { client: mockClient, env },
    );
    const r3 = await authEmailService.sendVerificationSuccessEmail(
      {
        to: "student@example.com",
        name: "Ada",
        loginUrl: "https://explainit.example/login?verified=1",
      },
      { client: mockClient, env },
    );

    assert.deepEqual([r1, r2, r3], [
      { delivered: true },
      { delivered: true },
      { delivered: true },
    ]);
    assert.equal(sent.length, 3);
  });

  it("handles missing config, API errors, and thrown errors gracefully", async () => {
    const unconfigured = await authEmailService.sendVerificationEmail(
      {
        to: "a@example.com",
        name: "A",
        verifyUrl: "https://explainit.example/verify",
        expiresInMinutes: 30,
      },
      { env: {} },
    );
    assert.deepEqual(unconfigured, {
      delivered: false,
      reason: "email_not_configured",
    });

    const apiErrorClient: ResendClientLike = {
      emails: {
        async send() {
          return { data: null, error: { name: "validation_error", message: "bad domain" } };
        },
      },
    };
    const apiFailed = await authEmailService.sendPasswordResetEmail(
      {
        to: "a@example.com",
        name: "A",
        resetUrl: "https://explainit.example/reset",
        expiresInMinutes: 30,
      },
      {
        client: apiErrorClient,
        env: { RESEND_API_KEY: "re_mock_test_key", EMAIL_FROM: "noreply@example.com" },
      },
    );
    assert.deepEqual(apiFailed, { delivered: false, reason: "delivery_failed" });

    const throwingClient: ResendClientLike = {
      emails: {
        async send() {
          throw new Error("network failure secret-key");
        },
      },
    };
    const thrown = await authEmailService.sendVerificationEmail(
      {
        to: "a@example.com",
        name: "A",
        verifyUrl: "https://explainit.example/verify",
        expiresInMinutes: 30,
      },
      {
        client: throwingClient,
        env: { RESEND_API_KEY: "re_mock_test_key", EMAIL_FROM: "noreply@example.com" },
      },
    );
    assert.deepEqual(thrown, { delivered: false, reason: "delivery_failed" });
  });
});

describe("email verification tokens and atomic consumption", () => {
  it("generates unique 30-minute CSPRNG tokens and stores only SHA-256 hashes", () => {
    const a = generateEmailVerificationToken();
    const b = generateEmailVerificationToken();
    assert.notEqual(a.rawToken, b.rawToken);
    assert.equal(a.tokenHash, hashToken(a.rawToken));
    assert.notEqual(a.tokenHash, a.rawToken);
    assert.equal(a.tokenHash.length, 64);
    assert.equal(EMAIL_VERIFICATION_TOKEN_TTL_MS, 30 * 60 * 1000);
    assert.equal(isTokenExpired(a.expiresAt), false);
  });

  it("invalidates prior tokens on resend, verifies once, and blocks reuse", async () => {
    const fake = createFakeVerificationPrisma([
      { id: "u-1", email: "ada@example.com", name: "Ada", emailVerified: null },
    ]);

    const first = await issueEmailVerificationToken(fake.prisma, "u-1");
    const second = await issueEmailVerificationToken(fake.prisma, "u-1");

    // Only the latest hashed token remains
    assert.equal(fake.tokens.length, 1);
    assert.equal(fake.tokens[0].tokenHash, second.tokenHash);

    // Old superseded token is rejected as invalid
    assert.deepEqual(
      await consumeEmailVerificationToken(fake.prisma, first.rawToken),
      { status: "invalid" },
    );

    // Latest token verifies atomically
    const verified = await consumeEmailVerificationToken(fake.prisma, second.rawToken);
    assert.equal(verified.status, "verified");
    assert.ok(fake.users[0].emailVerified instanceof Date);

    // Reusing the same token is rejected
    assert.deepEqual(
      await consumeEmailVerificationToken(fake.prisma, second.rawToken),
      { status: "already_used" },
    );
  });

  it("rejects malformed, unknown, and expired tokens without verifying the account", async () => {
    const fake = createFakeVerificationPrisma([
      { id: "u-2", email: "grace@example.com", name: "Grace", emailVerified: null },
    ]);

    assert.deepEqual(await consumeEmailVerificationToken(fake.prisma, ""), {
      status: "invalid",
    });
    assert.deepEqual(await consumeEmailVerificationToken(fake.prisma, "short"), {
      status: "invalid",
    });
    assert.deepEqual(
      await consumeEmailVerificationToken(fake.prisma, "bad token with spaces!!!!!!!!!"),
      { status: "invalid" },
    );
    assert.deepEqual(
      await consumeEmailVerificationToken(fake.prisma, "a".repeat(43)),
      { status: "invalid" },
    );

    const expired = await issueEmailVerificationToken(fake.prisma, "u-2", 1_000);
    const afterExpiry = new Date(Date.now() + 5_000);
    assert.deepEqual(
      await consumeEmailVerificationToken(fake.prisma, expired.rawToken, afterExpiry),
      { status: "expired" },
    );
    assert.equal(fake.users[0].emailVerified, null);
  });

  it("allows exactly one winner under concurrent verification attempts", async () => {
    const fake = createFakeVerificationPrisma([
      { id: "u-3", email: "alan@example.com", name: "Alan", emailVerified: null },
    ]);
    const token = await issueEmailVerificationToken(fake.prisma, "u-3");

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        consumeEmailVerificationToken(fake.prisma, token.rawToken),
      ),
    );

    assert.equal(results.filter((r) => r.status === "verified").length, 1);
    assert.equal(results.filter((r) => r.status === "already_used").length, 4);
  });

  it("enforces dedicated resend-verification rate-limit policy independently", async () => {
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
          reset: Date.now() + policy.windowMs,
        };
      },
    };

    for (let i = 0; i < RATE_LIMIT_POLICIES.resendVerificationPerEmail.limit; i += 1) {
      const ok = await checkRateLimit(
        "resendVerificationPerEmail",
        "User@Example.com",
        { backend },
      );
      assert.equal(ok.allowed, true);
    }

    const blocked = await checkRateLimit(
      "resendVerificationPerEmail",
      "user@example.com",
      { backend },
    );
    assert.equal(blocked.status, "limited");

    // Existing login policy remains completely independent
    const loginCheck = await checkRateLimit("loginPerEmail", "user@example.com", {
      backend,
    });
    assert.equal(loginCheck.allowed, true);
  });
});
