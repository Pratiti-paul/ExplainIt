import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AI_HELP_RATE_LIMIT } from "../src/features/ai-help/validation.ts";
import {
  checkRateLimit,
  hashRateLimitIdentifier,
  normalizeRateLimitEmail,
  RATE_LIMIT_POLICIES,
  RATE_LIMIT_UNAVAILABLE_RETRY_AFTER_SECONDS,
  readUpstashConfig,
  type RateLimitBackend,
  type RateLimitPolicyName,
} from "../src/lib/auth/rate-limit.ts";

function createInMemoryMockBackend(now: number): {
  backend: RateLimitBackend;
  seenKeys: string[];
} {
  const counts = new Map<string, number>();
  const seenKeys: string[] = [];

  return {
    seenKeys,
    backend: {
      async limit(policyName, hashedIdentifier) {
        const policy = RATE_LIMIT_POLICIES[policyName];
        const namespacedKey = `${policy.prefix}:${hashedIdentifier}`;
        seenKeys.push(namespacedKey);
        const next = (counts.get(namespacedKey) ?? 0) + 1;
        counts.set(namespacedKey, next);
        return {
          success: next <= policy.limit,
          remaining: Math.max(0, policy.limit - next),
          reset: now + policy.windowMs,
        };
      },
    },
  };
}

describe("Upstash Redis shared rate limiter", () => {
  it("preserves all exact policy thresholds, windows, and distinct namespaces", () => {
    assert.equal(RATE_LIMIT_POLICIES.aiHelpPerUser.limit, AI_HELP_RATE_LIMIT.limit);
    assert.equal(RATE_LIMIT_POLICIES.aiHelpPerUser.windowMs, AI_HELP_RATE_LIMIT.windowMs);

    assert.equal(RATE_LIMIT_POLICIES.loginPerIp.limit, 30);
    assert.equal(RATE_LIMIT_POLICIES.loginPerIp.windowMs, 15 * 60_000);

    assert.equal(RATE_LIMIT_POLICIES.loginPerEmail.limit, 10);
    assert.equal(RATE_LIMIT_POLICIES.loginPerEmail.windowMs, 15 * 60_000);

    assert.equal(RATE_LIMIT_POLICIES.registerPerIp.limit, 10);
    assert.equal(RATE_LIMIT_POLICIES.registerPerIp.windowMs, 60 * 60_000);

    assert.equal(RATE_LIMIT_POLICIES.forgotPasswordPerIp.limit, 10);
    assert.equal(RATE_LIMIT_POLICIES.forgotPasswordPerIp.windowMs, 15 * 60_000);

    assert.equal(RATE_LIMIT_POLICIES.forgotPasswordPerEmail.limit, 3);
    assert.equal(RATE_LIMIT_POLICIES.forgotPasswordPerEmail.windowMs, 15 * 60_000);

    assert.equal(RATE_LIMIT_POLICIES.resetPasswordPerIp.limit, 10);
    assert.equal(RATE_LIMIT_POLICIES.resetPasswordPerIp.windowMs, 15 * 60_000);

    const prefixes = Object.values(RATE_LIMIT_POLICIES).map((p) => p.prefix);
    assert.equal(new Set(prefixes).size, prefixes.length);
  });

  it("enforces within-limit and over-limit behavior across every policy", async () => {
    const now = 1_700_000_000_000;
    const { backend } = createInMemoryMockBackend(now);

    for (const [policyName, policy] of Object.entries(RATE_LIMIT_POLICIES) as Array<
      [RateLimitPolicyName, (typeof RATE_LIMIT_POLICIES)[RateLimitPolicyName]]
    >) {
      const id = `id-${policyName}`;
      for (let i = 0; i < policy.limit; i += 1) {
        const ok = await checkRateLimit(policyName, id, { backend, now });
        assert.equal(ok.allowed, true, `${policyName} request ${i + 1} should be allowed`);
        assert.equal(ok.status, "allowed");
        assert.equal(ok.remaining, policy.limit - (i + 1));
      }

      const blocked = await checkRateLimit(policyName, id, { backend, now });
      assert.equal(blocked.allowed, false, `${policyName} over-limit should be blocked`);
      assert.equal(blocked.status, "limited");
      assert.equal(blocked.remaining, 0);
      assert.equal(blocked.retryAfterSeconds, Math.ceil(policy.windowMs / 1000));
    }
  });

  it("keeps policies isolated so exhausting one never affects another", async () => {
    const now = 1_700_000_000_000;
    const { backend } = createInMemoryMockBackend(now);

    for (let i = 0; i < RATE_LIMIT_POLICIES.forgotPasswordPerEmail.limit; i += 1) {
      await checkRateLimit("forgotPasswordPerEmail", "user@example.com", {
        backend,
        now,
      });
    }
    const forgotBlocked = await checkRateLimit(
      "forgotPasswordPerEmail",
      "user@example.com",
      { backend, now },
    );
    assert.equal(forgotBlocked.status, "limited");

    const loginAllowed = await checkRateLimit(
      "loginPerEmail",
      "user@example.com",
      { backend, now },
    );
    assert.equal(loginAllowed.allowed, true);
    assert.equal(loginAllowed.status, "allowed");
  });

  it("normalizes and deterministically hashes email identifiers without storing raw emails", async () => {
    const now = 1_700_000_000_000;
    const { backend, seenKeys } = createInMemoryMockBackend(now);

    assert.equal(normalizeRateLimitEmail("  USER@Example.COM "), "user@example.com");

    const h1 = hashRateLimitIdentifier("  USER@Example.COM ", "email");
    const h2 = hashRateLimitIdentifier("user@example.com", "email");
    assert.equal(h1, h2);
    assert.equal(h1.length, 64);
    assert.equal(h1.includes("@"), false);
    assert.equal(h1.includes("example.com"), false);

    // Exhaust 3-request limit using mixed casing and whitespace variants.
    await checkRateLimit("forgotPasswordPerEmail", "  User@Example.COM ", { backend, now });
    await checkRateLimit("forgotPasswordPerEmail", "user@example.com", { backend, now });
    await checkRateLimit("forgotPasswordPerEmail", "USER@example.com  ", { backend, now });
    const fourth = await checkRateLimit("forgotPasswordPerEmail", "user@EXAMPLE.com", {
      backend,
      now,
    });

    assert.equal(fourth.allowed, false);
    assert.equal(fourth.status, "limited");
    for (const key of seenKeys) {
      assert.equal(key.includes("@"), false);
      assert.equal(key.toLowerCase().includes("user@example.com"), false);
    }
  });

  it("validates Upstash config strictly and rejects missing/insecure/malformed values", () => {
    assert.equal(readUpstashConfig({}), null);
    assert.equal(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
      null,
    );
    assert.equal(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "   ",
      }),
      null,
    );
    assert.equal(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "http://insecure.upstash.io",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
      null,
    );
    assert.equal(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "not-a-url",
        UPSTASH_REDIS_REST_TOKEN: "token",
      }),
      null,
    );
    assert.deepEqual(
      readUpstashConfig({
        UPSTASH_REDIS_REST_URL: "  https://example.upstash.io  ",
        UPSTASH_REDIS_REST_TOKEN: "  secret-token  ",
      }),
      {
        url: "https://example.upstash.io",
        token: "secret-token",
      },
    );
  });

  it("fails closed without falling back to memory when config is missing or Redis fails/times out", async () => {
    const missingConfig = await checkRateLimit("aiHelpPerUser", "user-1", {
      env: {},
    });
    assert.equal(missingConfig.allowed, false);
    assert.equal(missingConfig.status, "unavailable");
    assert.equal(
      missingConfig.retryAfterSeconds,
      RATE_LIMIT_UNAVAILABLE_RETRY_AFTER_SECONDS,
    );

    const throwingBackend: RateLimitBackend = {
      async limit() {
        throw new Error("ECONNREFUSED secret-token-value");
      },
    };
    const redisError = await checkRateLimit("loginPerIp", "203.0.113.10", {
      backend: throwingBackend,
    });
    assert.equal(redisError.allowed, false);
    assert.equal(redisError.status, "unavailable");
    assert.equal(
      redisError.retryAfterSeconds,
      RATE_LIMIT_UNAVAILABLE_RETRY_AFTER_SECONDS,
    );

    // Upstash returns success=true with reason="timeout" by default; verify we fail closed.
    const timeoutBackend: RateLimitBackend = {
      async limit() {
        return {
          success: true,
          remaining: 19,
          reset: Date.now() + 60_000,
          reason: "timeout",
        };
      },
    };
    const timedOut = await checkRateLimit("aiHelpPerUser", "user-1", {
      backend: timeoutBackend,
    });
    assert.equal(timedOut.allowed, false);
    assert.equal(timedOut.status, "unavailable");
  });

  it("handles concurrent requests atomically against the shared backend", async () => {
    const now = 1_700_000_000_000;
    const { backend } = createInMemoryMockBackend(now);

    const results = await Promise.all(
      Array.from({ length: 15 }, () =>
        checkRateLimit("registerPerIp", "198.51.100.42", { backend, now }),
      ),
    );

    const allowedCount = results.filter((r) => r.status === "allowed").length;
    const limitedCount = results.filter((r) => r.status === "limited").length;
    assert.equal(allowedCount, RATE_LIMIT_POLICIES.registerPerIp.limit);
    assert.equal(limitedCount, 5);
  });

  it("clamps Retry-After to at least 1 second when reset timestamp has passed", async () => {
    const now = 1_700_000_000_000;
    const pastResetBackend: RateLimitBackend = {
      async limit() {
        return { success: false, remaining: 0, reset: now - 5_000 };
      },
    };

    const res = await checkRateLimit("resetPasswordPerIp", "203.0.113.5", {
      backend: pastResetBackend,
      now,
    });
    assert.equal(res.allowed, false);
    assert.equal(res.status, "limited");
    assert.equal(res.retryAfterSeconds, 1);
  });
});
