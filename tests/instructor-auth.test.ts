import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getAuthorizedInstructorEmail,
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isAuthorizedInstructorEmail,
  normalizeEmail,
} from "../src/lib/auth/instructor-policy.ts";

describe("instructor authorization policy", () => {
  it("normalizes emails with trim and lowercase", () => {
    assert.equal(normalizeEmail("  ABC@Gmail.COM "), "abc@gmail.com");
    assert.equal(normalizeEmail(""), "");
    assert.equal(normalizeEmail(null), "");
    assert.equal(normalizeEmail(undefined), "");
  });

  it("fails closed when COURSE_INSTRUCTOR_EMAIL is missing, blank, or malformed", () => {
    assert.equal(getAuthorizedInstructorEmail({}), null);
    assert.equal(
      getAuthorizedInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "" }),
      null,
    );
    assert.equal(
      getAuthorizedInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "   " }),
      null,
    );
    assert.equal(
      getAuthorizedInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "not-an-email" }),
      null,
    );
    assert.equal(
      getAuthorizedInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "abc@" }),
      null,
    );
    assert.equal(
      getAuthorizedInstructorEmail({ COURSE_INSTRUCTOR_EMAIL: "@gmail.com" }),
      null,
    );
    assert.equal(
      getAuthorizedInstructorEmail({
        COURSE_INSTRUCTOR_EMAIL: "abc@gmail.com extra",
      }),
      null,
    );

    assert.equal(isAuthorizedInstructorEmail("abc@gmail.com", {}), false);
    assert.equal(
      isAuthorizedInstructorEmail("abc@gmail.com", {
        COURSE_INSTRUCTOR_EMAIL: "invalid",
      }),
      false,
    );
  });

  it("authorizes only the exact normalized configured instructor email", () => {
    const env = { COURSE_INSTRUCTOR_EMAIL: "  Instructor@ExplainIt.Test  " };

    assert.equal(
      isAuthorizedInstructorEmail("instructor@explainit.test", env),
      true,
    );
    assert.equal(
      isAuthorizedInstructorEmail("  INSTRUCTOR@EXPLAINIT.TEST ", env),
      true,
    );

    assert.equal(
      isAuthorizedInstructorEmail("student@explainit.test", env),
      false,
    );
    assert.equal(
      isAuthorizedInstructorEmail("instructor@explainit.test.evil.com", env),
      false,
    );
    assert.equal(
      isAuthorizedInstructorEmail("xinstructor@explainit.test", env),
      false,
    );
    assert.equal(
      isAuthorizedInstructorEmail("instructor+alias@explainit.test", env),
      false,
    );
    assert.equal(isAuthorizedInstructorEmail("", env), false);
    assert.equal(isAuthorizedInstructorEmail(null, env), false);
    assert.equal(isAuthorizedInstructorEmail(undefined, env), false);
    assert.equal(isAuthorizedInstructorEmail("not-an-email", env), false);
  });

  it("handles different-length Unicode strings safely without throwing", () => {
    const env = { COURSE_INSTRUCTOR_EMAIL: "owner@example.com" };
    assert.equal(isAuthorizedInstructorEmail("owñer@example.com", env), false);
    assert.equal(isAuthorizedInstructorEmail("a@b.co", env), false);
    assert.equal(
      isAuthorizedInstructorEmail(
        "very-long-student-email-address@example.com",
        env,
      ),
      false,
    );
  });

  it("exports a safe generic unauthorized message that leaks no config", () => {
    assert.equal(
      INSTRUCTOR_UNAUTHORIZED_ERROR.toLowerCase().includes("env"),
      false,
    );
    assert.equal(INSTRUCTOR_UNAUTHORIZED_ERROR.includes("@"), false);
  });
});
