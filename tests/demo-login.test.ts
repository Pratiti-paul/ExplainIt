import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  seedDemoEnvironment,
  type SeedDemoPrismaLike,
} from "../prisma/seed-demo-lib.ts";
import {
  demoLoginRequestSchema,
  getDemoAvailability,
  readDemoCredentials,
} from "../src/lib/auth/demo.ts";
import {
  checkRateLimit,
  RATE_LIMIT_POLICIES,
  type RateLimitBackend,
} from "../src/lib/auth/rate-limit.ts";

function createFakeDemoPrisma(
  initialCourses: Array<{ slug: string; instructorId: string }> = [],
) {
  const users: Array<{
    id: string;
    name: string;
    username: string;
    email: string;
    passwordHash: string;
    role: "STUDENT" | "INSTRUCTOR";
    emailVerified: Date;
  }> = [];
  const courses: Array<{
    id: string;
    slug: string;
    instructorId: string;
    modules: Array<{ lessons: Array<{ id: string }> }>;
  }> = initialCourses.map((c, idx) => ({
    id: `existing-course-${idx}`,
    slug: c.slug,
    instructorId: c.instructorId,
    modules: [{ lessons: [{ id: `l-ex-${idx}` }] }],
  }));
  const enrollments = new Map<string, { id: string }>();
  const completions = new Set<string>();
  let seq = 0;

  const prisma: SeedDemoPrismaLike = {
    user: {
      async findUnique({ where }) {
        if ("email" in where) {
          const u = users.find((row) => row.email === where.email);
          return u ? { id: u.id, role: u.role, email: u.email } : null;
        }
        const u = users.find((row) => row.username === where.username);
        return u ? { id: u.id } : null;
      },
      async create({ data }) {
        seq += 1;
        const created = { id: `u-${seq}`, ...data };
        users.push(created);
        return { id: created.id };
      },
      async update({ where, data }) {
        const u = users.find((row) => row.id === where.id);
        if (!u) throw new Error("User not found");
        if (data.passwordHash) u.passwordHash = data.passwordHash;
        if (data.role) u.role = data.role;
        if (data.emailVerified) u.emailVerified = data.emailVerified;
        return { id: u.id };
      },
    },
    course: {
      async findUnique({ where }) {
        const c = courses.find((row) => row.slug === where.slug);
        return c ?? null;
      },
      async create({ data }) {
        seq += 1;
        const created = {
          id: `c-${seq}`,
          slug: data.slug,
          instructorId: data.instructorId,
          modules: data.modules.create.map((m, mi) => ({
            lessons: m.lessons.create.map((_l, li) => ({
              id: `c-${seq}-m${mi}-l${li}`,
            })),
          })),
        };
        courses.push(created);
        return { id: created.id, modules: created.modules };
      },
    },
    enrollment: {
      async upsert({ where }) {
        const key = `${where.userId_courseId.userId}:${where.userId_courseId.courseId}`;
        if (!enrollments.has(key)) {
          seq += 1;
          enrollments.set(key, { id: `e-${seq}` });
        }
        return enrollments.get(key)!;
      },
    },
    lessonCompletion: {
      async upsert({ where }) {
        const key = `${where.enrollmentId_lessonId.enrollmentId}:${where.enrollmentId_lessonId.lessonId}`;
        completions.add(key);
        return { id: key };
      },
    },
  };

  return { prisma, users, courses, enrollments, completions };
}

describe("recruiter demo login configuration and safety", () => {
  it("validates demo env vars and blocks reusing COURSE_INSTRUCTOR_EMAIL or duplicate emails", () => {
    assert.deepEqual(getDemoAvailability({}), {
      studentAvailable: false,
      instructorAvailable: false,
    });

    // Block reusing the owner's instructor account as demo instructor or student
    const ownerCollision = {
      COURSE_INSTRUCTOR_EMAIL: "owner@example.com",
      DEMO_STUDENT_EMAIL: "OWNER@example.com",
      DEMO_STUDENT_PASSWORD: "StudentPassword1!",
      DEMO_INSTRUCTOR_EMAIL: "owner@example.com",
      DEMO_INSTRUCTOR_PASSWORD: "InstructorPassword1!",
    };
    assert.equal(readDemoCredentials("student", ownerCollision), null);
    assert.equal(readDemoCredentials("instructor", ownerCollision), null);

    // Block identical student & instructor demo emails
    const duplicateDemo = {
      DEMO_STUDENT_EMAIL: "demo@example.com",
      DEMO_STUDENT_PASSWORD: "Password1!",
      DEMO_INSTRUCTOR_EMAIL: "DEMO@example.com",
      DEMO_INSTRUCTOR_PASSWORD: "Password2!",
    };
    assert.equal(readDemoCredentials("student", duplicateDemo), null);
    assert.equal(readDemoCredentials("instructor", duplicateDemo), null);

    // Valid distinct demo accounts
    const valid = {
      COURSE_INSTRUCTOR_EMAIL: "owner@example.com",
      DEMO_STUDENT_EMAIL: "student-demo@example.com",
      DEMO_STUDENT_PASSWORD: "StudentDemoPassword1!",
      DEMO_INSTRUCTOR_EMAIL: "instructor-demo@example.com",
      DEMO_INSTRUCTOR_PASSWORD: "InstructorDemoPassword1!",
    };
    const availability = getDemoAvailability(valid);
    assert.deepEqual(availability, {
      studentAvailable: true,
      instructorAvailable: true,
    });
    const serialized = JSON.stringify(availability);
    assert.equal(serialized.includes("StudentDemoPassword1!"), false);
    assert.equal(serialized.includes("InstructorDemoPassword1!"), false);
    assert.equal(serialized.includes("@"), false);
  });

  it("validates demo login request role strictly", () => {
    assert.equal(demoLoginRequestSchema.safeParse({ role: "student" }).success, true);
    assert.equal(demoLoginRequestSchema.safeParse({ role: "instructor" }).success, true);
    assert.equal(demoLoginRequestSchema.safeParse({ role: "admin" }).success, false);
    assert.equal(demoLoginRequestSchema.safeParse({ role: "INSTRUCTOR" }).success, false);
    assert.equal(demoLoginRequestSchema.safeParse({}).success, false);
  });

  it("enforces dedicated demoLoginPerIp rate limit", async () => {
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

    for (let i = 0; i < RATE_LIMIT_POLICIES.demoLoginPerIp.limit; i += 1) {
      assert.equal(
        (await checkRateLimit("demoLoginPerIp", "203.0.113.10", { backend }))
          .allowed,
        true,
      );
    }
    const blocked = await checkRateLimit("demoLoginPerIp", "203.0.113.10", {
      backend,
    });
    assert.equal(blocked.status, "limited");
  });
});

describe("idempotent demo environment provisioning", () => {
  const validEnv = {
    COURSE_INSTRUCTOR_EMAIL: "owner@example.com",
    DEMO_STUDENT_EMAIL: "demo-student@example.test",
    DEMO_STUDENT_PASSWORD: "StudentDemoPassword1!",
    DEMO_INSTRUCTOR_EMAIL: "demo-instructor@example.test",
    DEMO_INSTRUCTOR_PASSWORD: "InstructorDemoPassword1!",
  };

  it("refuses to run when demo credentials collide with owner or are missing", async () => {
    const fake = createFakeDemoPrisma();
    await assert.rejects(
      () => seedDemoEnvironment({ prisma: fake.prisma, env: {} }),
      /missing, invalid, or collide/,
    );
    await assert.rejects(
      () =>
        seedDemoEnvironment({
          prisma: fake.prisma,
          env: {
            ...validEnv,
            DEMO_INSTRUCTOR_EMAIL: "owner@example.com",
          },
        }),
      /missing, invalid, or collide/,
    );
    assert.equal(fake.users.length, 0);
  });

  it("provisions dedicated STUDENT and INSTRUCTOR demo users, courses, enrollments, and progress idempotently", async () => {
    const fake = createFakeDemoPrisma();

    const first = await seedDemoEnvironment({
      prisma: fake.prisma,
      env: validEnv,
    });
    assert.equal(first.studentCreated, true);
    assert.equal(first.instructorCreated, true);
    assert.equal(first.coursesCreated, 2);
    assert.equal(first.enrollmentsEnsured, 2);
    assert.equal(first.completionsEnsured, 3);

    const student = fake.users.find((u) => u.role === "STUDENT");
    const instructor = fake.users.find((u) => u.role === "INSTRUCTOR");
    assert.ok(student && student.emailVerified instanceof Date);
    assert.ok(instructor && instructor.emailVerified instanceof Date);
    assert.notEqual(student.passwordHash, validEnv.DEMO_STUDENT_PASSWORD);
    assert.notEqual(instructor.passwordHash, validEnv.DEMO_INSTRUCTOR_PASSWORD);

    // Repeat run is completely idempotent
    const second = await seedDemoEnvironment({
      prisma: fake.prisma,
      env: validEnv,
    });
    assert.equal(second.studentCreated, false);
    assert.equal(second.instructorCreated, false);
    assert.equal(second.coursesCreated, 0);
    assert.equal(second.coursesSkipped, 2);
    assert.equal(fake.users.length, 2);
    assert.equal(fake.courses.length, 2);
    assert.equal(fake.enrollments.size, 2);
    assert.equal(fake.completions.size, 3);
  });

  it("aborts safely if a demo course slug is already owned by another instructor", async () => {
    const fake = createFakeDemoPrisma([
      { slug: "demo-problem-solving-python", instructorId: "real-owner-id" },
    ]);

    await assert.rejects(
      () => seedDemoEnvironment({ prisma: fake.prisma, env: validEnv }),
      /already owned by another account/,
    );
  });
});
