import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkEmailReadiness,
  isValidEmailFrom,
  readResendConfig,
} from "../src/lib/auth/email.ts";
import { checkAuthReadiness } from "../src/lib/auth/readiness.ts";

describe("authentication configuration readiness", () => {
  it("validates EMAIL_FROM formats safely", () => {
    assert.equal(isValidEmailFrom("noreply@explainit.example"), true);
    assert.equal(isValidEmailFrom("ExplainIt <noreply@explainit.example>"), true);
    assert.equal(isValidEmailFrom(""), false);
    assert.equal(isValidEmailFrom("not-an-email"), false);
    assert.equal(isValidEmailFrom("ExplainIt <bad>"), false);
    assert.equal(isValidEmailFrom("a@b.com\nBcc: evil@example.com"), false);
  });

  it("distinguishes missing vs invalid Resend configuration", () => {
    const missing = checkEmailReadiness({});
    assert.equal(missing.status, "missing_config");
    assert.equal(missing.resendApiKey, "missing");
    assert.equal(missing.emailFrom, "missing");
    assert.equal(missing.appUrl, "fallback");

    const invalid = checkEmailReadiness({
      RESEND_API_KEY: "not-a-resend-key",
      EMAIL_FROM: "bad-sender",
      APP_URL: "javascript:alert(1)",
    });
    assert.equal(invalid.status, "invalid_config");
    assert.equal(invalid.resendApiKey, "invalid");
    assert.equal(invalid.emailFrom, "invalid");
    assert.equal(invalid.appUrl, "invalid");
    assert.equal(readResendConfig({
      RESEND_API_KEY: "not-a-resend-key",
      EMAIL_FROM: "bad-sender",
    }), null);

    const ready = checkEmailReadiness({
      RESEND_API_KEY: "re_valid_test_key_123",
      EMAIL_FROM: "ExplainIt <noreply@explainit.example>",
      APP_URL: "https://explainit.example",
    });
    assert.equal(ready.status, "configured");
    assert.equal(ready.resendApiKey, "configured");
    assert.equal(ready.emailFrom, "configured");
    assert.equal(ready.appUrl, "configured");
  });

  it("reports complete auth readiness without exposing secret values", () => {
    const partial = checkAuthReadiness({
      DATABASE_URL: "postgresql://user:supersecret@host/db",
      DIRECT_URL: "postgresql://user:supersecret@host/db",
      NEXTAUTH_URL: "http://localhost:3000",
      NEXTAUTH_SECRET: "a".repeat(48),
    });

    assert.equal(partial.database.ready, true);
    assert.equal(partial.auth.ready, true);
    assert.equal(partial.rateLimit.ready, false);
    assert.equal(partial.email.ready, false);
    assert.equal(partial.readyForLogin, false);
    assert.equal(partial.readyForFullAuth, false);

    const serialized = JSON.stringify(partial);
    assert.equal(serialized.includes("supersecret"), false);
    assert.equal(serialized.includes("a".repeat(16)), false);

    const full = checkAuthReadiness({
      DATABASE_URL: "postgresql://user:pass@host/db",
      DIRECT_URL: "postgresql://user:pass@host/db",
      NEXTAUTH_URL: "https://explainit.example",
      NEXTAUTH_SECRET: "s".repeat(48),
      UPSTASH_REDIS_REST_URL: "https://example.upstash.io",
      UPSTASH_REDIS_REST_TOKEN: "upstash-secret",
      RESEND_API_KEY: "re_valid_test_key_123",
      EMAIL_FROM: "ExplainIt <noreply@explainit.example>",
      APP_URL: "https://explainit.example",
    });

    assert.equal(full.readyForLogin, true);
    assert.equal(full.readyForFullAuth, true);
  });
});
