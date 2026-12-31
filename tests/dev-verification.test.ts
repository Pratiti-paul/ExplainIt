import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createDevVerifyCookieValue,
  DEV_VERIFICATION_DISABLED_MESSAGE,
  executeDevelopmentVerification,
  isDevelopmentVerificationEnabled,
  verifyDevVerifyCookieValue,
  type DevVerifyUserRecord,
} from "../src/lib/auth/dev-verification.ts";

describe("development-only email verification", () => {
  it("enables dev verification strictly when NODE_ENV === 'development'", () => {
    assert.equal(isDevelopmentVerificationEnabled("development"), true);
    assert.equal(isDevelopmentVerificationEnabled("production"), false);
    assert.equal(isDevelopmentVerificationEnabled("test"), false);
    assert.equal(isDevelopmentVerificationEnabled("staging"), false);
    assert.equal(isDevelopmentVerificationEnabled("dev"), false);
    assert.equal(isDevelopmentVerificationEnabled("DEVELOPMENT"), false);
    assert.equal(isDevelopmentVerificationEnabled(""), false);
    assert.equal(isDevelopmentVerificationEnabled(undefined), false);
  });

  it("signs and validates short-lived HMAC pending-verification cookies", () => {
    const secret = "test-secret-for-dev-verify-cookie-123456";
    const now = 1_700_000_000_000;
    const cookie = createDevVerifyCookieValue("user-123", secret, now, 60_000);

    assert.deepEqual(verifyDevVerifyCookieValue(cookie, secret, now + 1_000), {
      userId: "user-123",
    });

    // Expired
    assert.equal(verifyDevVerifyCookieValue(cookie, secret, now + 61_000), null);
    // Wrong secret
    assert.equal(verifyDevVerifyCookieValue(cookie, "other-secret", now), null);
    // Tampered user ID
    const tampered = cookie.replace("user-123", "user-999");
    assert.equal(verifyDevVerifyCookieValue(tampered, secret, now), null);
    // Malformed
    assert.equal(verifyDevVerifyCookieValue("bad-cookie", secret, now), null);
    assert.equal(verifyDevVerifyCookieValue(undefined, secret, now), null);
  });

  it("blocks development verification unconditionally outside development mode", async () => {
    let verifiedCount = 0;
    const user: DevVerifyUserRecord = {
      id: "u-1",
      emailVerified: null,
      passwordHash: "hash-1",
    };

    for (const env of ["production", "test", "staging", undefined]) {
      const result = await executeDevelopmentVerification({
        nodeEnv: env,
        cookieUserId: "u-1",
        credentials: { email: "test@example.com", password: "correct" },
        findUserById: async () => user,
        findUserByEmail: async () => user,
        verifyPasswordFn: async () => true,
        verifyDummyPasswordFn: async () => {},
        markUserVerified: async () => {
          verifiedCount += 1;
        },
      });
      assert.equal(result.success, false);
      assert.equal(result.message, DEV_VERIFICATION_DISABLED_MESSAGE);
    }

    assert.equal(verifiedCount, 0);
  });

  it("verifies only the pending cookie user in development and leaves other users untouched", async () => {
    const users = new Map<string, DevVerifyUserRecord & { role: string }>([
      ["u-new", { id: "u-new", emailVerified: null, passwordHash: "h1", role: "STUDENT" }],
      ["u-other", { id: "u-other", emailVerified: null, passwordHash: "h2", role: "INSTRUCTOR" }],
    ]);

    const verifiedAt = new Date("2026-12-31T14:00:00.000Z");
    const result = await executeDevelopmentVerification({
      nodeEnv: "development",
      cookieUserId: "u-new",
      findUserById: async (id) => users.get(id) ?? null,
      findUserByEmail: async () => null,
      verifyPasswordFn: async () => false,
      verifyDummyPasswordFn: async () => {},
      markUserVerified: async (id, ts) => {
        const u = users.get(id);
        if (u) u.emailVerified = ts;
      },
      now: verifiedAt,
    });

    assert.equal(result.success, true);
    assert.deepEqual(users.get("u-new")?.emailVerified, verifiedAt);
    assert.equal(users.get("u-new")?.role, "STUDENT");
    assert.equal(users.get("u-new")?.passwordHash, "h1");
    assert.equal(users.get("u-other")?.emailVerified, null);
    assert.equal(users.get("u-other")?.role, "INSTRUCTOR");
  });

  it("requires valid password proof for existing local fake-email accounts and preserves roles", async () => {
    const inst: DevVerifyUserRecord & { email: string; role: string } = {
      id: "u-inst",
      email: "fake-inst@local.test",
      emailVerified: null,
      passwordHash: "stored-hash",
      role: "INSTRUCTOR",
    };
    let dummyCalls = 0;

    // Unknown email triggers dummy hash check
    const unknown = await executeDevelopmentVerification({
      nodeEnv: "development",
      cookieUserId: null,
      credentials: { email: "nobody@local.test", password: "wrong" },
      findUserById: async () => null,
      findUserByEmail: async () => null,
      verifyPasswordFn: async () => false,
      verifyDummyPasswordFn: async () => {
        dummyCalls += 1;
      },
      markUserVerified: async () => {
        throw new Error("Should not verify unknown user");
      },
    });
    assert.equal(unknown.success, false);
    assert.equal(dummyCalls, 1);

    // Wrong password rejected
    const wrongPw = await executeDevelopmentVerification({
      nodeEnv: "development",
      cookieUserId: null,
      credentials: { email: "FAKE-INST@local.test", password: "wrong" },
      findUserById: async () => null,
      findUserByEmail: async (email) => (email === inst.email ? inst : null),
      verifyPasswordFn: async (pw) => pw === "correct-pw",
      verifyDummyPasswordFn: async () => {},
      markUserVerified: async () => {
        throw new Error("Should not verify on wrong password");
      },
    });
    assert.equal(wrongPw.success, false);
    assert.equal(inst.emailVerified, null);

    // Valid password verifies ONLY that account and preserves INSTRUCTOR role
    const verifiedAt = new Date("2026-12-31T14:05:00.000Z");
    const ok = await executeDevelopmentVerification({
      nodeEnv: "development",
      cookieUserId: null,
      credentials: { email: "  FAKE-INST@local.test ", password: "correct-pw" },
      findUserById: async () => null,
      findUserByEmail: async (email) => (email === inst.email ? inst : null),
      verifyPasswordFn: async (pw) => pw === "correct-pw",
      verifyDummyPasswordFn: async () => {},
      markUserVerified: async (_id, ts) => {
        inst.emailVerified = ts;
      },
      now: verifiedAt,
    });
    assert.equal(ok.success, true);
    assert.deepEqual(inst.emailVerified, verifiedAt);
    assert.equal(inst.role, "INSTRUCTOR");
    assert.equal(inst.passwordHash, "stored-hash");

    // Repeat call reports alreadyVerified without mutating timestamp
    const again = await executeDevelopmentVerification({
      nodeEnv: "development",
      cookieUserId: null,
      credentials: { email: "fake-inst@local.test", password: "correct-pw" },
      findUserById: async () => null,
      findUserByEmail: async (email) => (email === inst.email ? inst : null),
      verifyPasswordFn: async (pw) => pw === "correct-pw",
      verifyDummyPasswordFn: async () => {},
      markUserVerified: async () => {
        throw new Error("Should not update already verified user");
      },
    });
    assert.equal(again.success, true);
    assert.equal(again.alreadyVerified, true);
  });
});
