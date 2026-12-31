import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  promoteConfiguredInstructor,
  resolvePromotionEmail,
  type PromoteInstructorPrismaLike,
  type PromotionUserRecord,
} from "../prisma/promote-instructor-lib.ts";

function createFakePrisma(users: Array<PromotionUserRecord & { email: string }>) {
  let updateCalls = 0;

  const prisma: PromoteInstructorPrismaLike = {
    user: {
      async findMany({ where, take }) {
        const needle = where.email.equals.toLowerCase();
        return users
          .filter((u) => u.email.trim().toLowerCase() === needle)
          .slice(0, take)
          .map((u) => ({ id: u.id, role: u.role }));
      },
      async update({ where, data }) {
        updateCalls += 1;
        const target = users.find((u) => u.id === where.id);
        if (!target) throw new Error("User not found");
        target.role = data.role;
        return { id: target.id, role: target.role };
      },
    },
  };

  return {
    prisma,
    getUpdateCalls: () => updateCalls,
    getUsers: () => users,
  };
}

describe("controlled instructor promotion script", () => {
  it("fails safely when COURSE_INSTRUCTOR_EMAIL is missing, blank, or malformed", () => {
    assert.throws(
      () => resolvePromotionEmail({}),
      /Missing COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.throws(
      () => resolvePromotionEmail({ COURSE_INSTRUCTOR_EMAIL: "   " }),
      /Missing COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.throws(
      () => resolvePromotionEmail({ COURSE_INSTRUCTOR_EMAIL: "invalid-email" }),
      /Invalid COURSE_INSTRUCTOR_EMAIL/,
    );
    assert.equal(
      resolvePromotionEmail({ COURSE_INSTRUCTOR_EMAIL: "  Owner@Example.com " }),
      "owner@example.com",
    );
  });

  it("fails safely when no matching user exists without creating or promoting", async () => {
    const fake = createFakePrisma([
      { id: "u-1", email: "student@example.com", role: "STUDENT" },
    ]);

    await assert.rejects(
      () =>
        promoteConfiguredInstructor({
          prisma: fake.prisma,
          env: { COURSE_INSTRUCTOR_EMAIL: "missing@example.com" },
        }),
      /No existing user account matches/,
    );
    assert.equal(fake.getUpdateCalls(), 0);
    assert.equal(fake.getUsers()[0].role, "STUDENT");
  });

  it("fails safely when multiple accounts match ambiguously", async () => {
    const fake = createFakePrisma([
      { id: "u-1", email: "owner@example.com", role: "STUDENT" },
      { id: "u-2", email: "OWNER@example.com", role: "STUDENT" },
    ]);

    await assert.rejects(
      () =>
        promoteConfiguredInstructor({
          prisma: fake.prisma,
          env: { COURSE_INSTRUCTOR_EMAIL: "owner@example.com" },
        }),
      /Multiple accounts matched/,
    );
    assert.equal(fake.getUpdateCalls(), 0);
    assert.equal(fake.getUsers().every((u) => u.role === "STUDENT"), true);
  });

  it("promotes only the single matching account and is idempotent on repeat runs", async () => {
    const fake = createFakePrisma([
      { id: "u-owner", email: "owner@example.com", role: "STUDENT" },
      { id: "u-student", email: "student@example.com", role: "STUDENT" },
    ]);

    const first = await promoteConfiguredInstructor({
      prisma: fake.prisma,
      env: { COURSE_INSTRUCTOR_EMAIL: "  OWNER@Example.com " },
    });
    assert.deepEqual(first, { status: "promoted", promoted: true });
    assert.equal(fake.getUpdateCalls(), 1);
    assert.equal(fake.getUsers()[0].role, "INSTRUCTOR");
    assert.equal(fake.getUsers()[1].role, "STUDENT");

    const second = await promoteConfiguredInstructor({
      prisma: fake.prisma,
      env: { COURSE_INSTRUCTOR_EMAIL: "owner@example.com" },
    });
    assert.deepEqual(second, { status: "already_instructor", promoted: false });
    assert.equal(fake.getUpdateCalls(), 1);
    assert.equal(fake.getUsers()[1].role, "STUDENT");
  });
});
