import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isInstructorRole,
} from "../src/lib/auth/instructor-policy.ts";
import { signupSchema } from "../src/lib/auth/validation.ts";

describe("database-backed instructor role policy", () => {
  it("grants instructor privileges exclusively to the exact INSTRUCTOR role", () => {
    assert.equal(isInstructorRole("INSTRUCTOR"), true);
    assert.equal(isInstructorRole("STUDENT"), false);
    assert.equal(isInstructorRole("instructor"), false);
    assert.equal(isInstructorRole("ADMIN"), false);
    assert.equal(isInstructorRole(""), false);
    assert.equal(isInstructorRole(null), false);
    assert.equal(isInstructorRole(undefined), false);
  });

  it("exports a safe generic unauthorized error message", () => {
    assert.equal(
      INSTRUCTOR_UNAUTHORIZED_ERROR.toLowerCase().includes("env"),
      false,
    );
    assert.equal(INSTRUCTOR_UNAUTHORIZED_ERROR.includes("@"), false);
  });

  it("strips client-supplied privileged role fields during signup validation", () => {
    const parsed = signupSchema.safeParse({
      name: "New Learner",
      username: "new_learner",
      email: "learner@example.com",
      password: "StrongPassword1!",
      confirmPassword: "StrongPassword1!",
      acceptTerms: true,
      role: "INSTRUCTOR",
      isInstructor: true,
      emailVerified: "2026-01-01T00:00:00.000Z",
    });

    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal("role" in parsed.data, false);
      assert.equal("isInstructor" in parsed.data, false);
      assert.equal("emailVerified" in parsed.data, false);
    }
  });
});
