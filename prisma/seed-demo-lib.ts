import { hashPassword } from "../src/lib/auth/password.ts";
import { readDemoCredentials } from "../src/lib/auth/demo.ts";

export interface DemoCourseBlueprint {
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  estimatedDuration: string;
  modules: Array<{
    title: string;
    description: string;
    lessons: Array<{
      title: string;
      description: string;
      lessonType: "READING" | "EXERCISE" | "PROJECT" | "QUIZ";
      durationMinutes: number;
      content: string;
    }>;
  }>;
}

export const DEMO_COURSES: readonly DemoCourseBlueprint[] = [
  {
    slug: "demo-problem-solving-python",
    title: "Problem Solving with Python (Demo Course)",
    shortDescription:
      "A concise guided demo course introducing structured thinking, loops, functions, and clean Python habits.",
    description: [
      "## Overview",
      "",
      "This dedicated demo course showcases how ExplainIt structures interactive courses, lessons, and student progress tracking.",
      "",
      "### What You'll Explore",
      "- Breaking down programming problems step by step",
      "- Writing readable functions with clear inputs and outputs",
      "- Tracing time complexity intuitively before optimizing",
    ].join("\n"),
    category: "Programming",
    difficulty: "BEGINNER",
    estimatedDuration: "3 hours",
    modules: [
      {
        title: "Thinking in Steps",
        description: "Turn open-ended questions into small, testable Python solutions.",
        lessons: [
          {
            title: "Decomposing a Problem Clearly",
            description: "Identify inputs, edge cases, and expected outputs before coding.",
            lessonType: "READING",
            durationMinutes: 15,
            content: [
              "## Decomposing a Problem Clearly",
              "",
              "Strong solutions begin with clear problem framing rather than jumping straight into syntax.",
              "",
              "### A Simple 3-Step Checklist",
              "1. Restate the input and output types in plain English.",
              "2. Test your intuition on two normal examples and one edge case.",
              "3. Write a small readable function before optimizing.",
              "",
              "```python",
              "def count_vowels(text: str) -> int:",
              "    vowels = set('aeiou')",
              "    return sum(1 for ch in text.lower() if ch in vowels)",
              "```",
            ].join("\n"),
          },
          {
            title: "Tracing Loops & State",
            description: "Walk through loop variables line by line to prevent off-by-one bugs.",
            lessonType: "EXERCISE",
            durationMinutes: 20,
            content: [
              "## Tracing Loops & State",
              "",
              "Keeping a small trace table catches logic errors quickly.",
              "",
              "```python",
              "def running_total(nums: list[int]) -> list[int]:",
              "    total = 0",
              "    result = []",
              "    for value in nums:",
              "        total += value",
              "        result.append(total)",
              "    return result",
              "```",
            ].join("\n"),
          },
        ],
      },
      {
        title: "Reusable Functions",
        description: "Organize solutions cleanly using cohesive helpers.",
        lessons: [
          {
            title: "Writing Clear Function Contracts",
            description: "Name functions for what they return and guard against empty inputs.",
            lessonType: "READING",
            durationMinutes: 18,
            content: [
              "## Writing Clear Function Contracts",
              "",
              "Readable code explains intent without extra guesswork.",
              "",
              "```python",
              "def average(scores: list[float]) -> float:",
              "    if not scores:",
              "        return 0.0",
              "    return sum(scores) / len(scores)",
              "```",
            ].join("\n"),
          },
        ],
      },
    ],
  },
  {
    slug: "demo-web-foundations",
    title: "Modern Web Foundations (Demo Course)",
    shortDescription:
      "Explore semantic HTML, responsive CSS layout patterns, and accessible interactive UI fundamentals.",
    description: [
      "## Overview",
      "",
      "A curated demo course owned by the demo instructor account, illustrating multi-module curriculum management and published lesson progress.",
      "",
      "### Key Topics",
      "- Semantic document structure and accessibility",
      "- Flexible layouts with Grid and Flexbox",
      "- Clear visual hierarchy and keyboard navigation",
    ].join("\n"),
    category: "Web Development",
    difficulty: "BEGINNER",
    estimatedDuration: "2.5 hours",
    modules: [
      {
        title: "Semantic Structure",
        description: "Build accessible pages that communicate meaning to browsers and assistive tools.",
        lessons: [
          {
            title: "Landmarks and Heading Hierarchy",
            description: "Use header, nav, main, section, and ordered headings cleanly.",
            lessonType: "READING",
            durationMinutes: 15,
            content: [
              "## Landmarks and Heading Hierarchy",
              "",
              "Proper semantic HTML gives every learner—including screen-reader users—predictable navigation and clear content structure.",
            ].join("\n"),
          },
          {
            title: "Responsive Layout Check",
            description: "Verify clean spacing from mobile viewports to desktop screens.",
            lessonType: "QUIZ",
            durationMinutes: 10,
            content: [
              "## Responsive Layout Check",
              "",
              "Review how flexible columns collapse cleanly on narrow screens while preserving legible line lengths and touch targets.",
            ].join("\n"),
          },
        ],
      },
    ],
  },
] as const;

export interface SeedDemoPrismaLike {
  user: {
    findUnique(args: {
      where: { email: string } | { username: string };
      select: { id: true; role?: true; email?: true };
    }): Promise<{ id: string; role?: string; email?: string } | null>;
    create(args: {
      data: {
        name: string;
        username: string;
        email: string;
        passwordHash: string;
        role: "STUDENT" | "INSTRUCTOR";
        emailVerified: Date;
      };
      select: { id: true };
    }): Promise<{ id: string }>;
    update(args: {
      where: { id: string };
      data: {
        passwordHash?: string;
        role?: "STUDENT" | "INSTRUCTOR";
        emailVerified?: Date;
      };
      select: { id: true };
    }): Promise<{ id: string }>;
  };
  course: {
    findUnique(args: {
      where: { slug: string };
      select: {
        id: true;
        instructorId: true;
        modules: {
          orderBy: { position: "asc" };
          select: {
            lessons: {
              orderBy: { position: "asc" };
              select: { id: true };
            };
          };
        };
      };
    }): Promise<{
      id: string;
      instructorId: string;
      modules: Array<{ lessons: Array<{ id: string }> }>;
    } | null>;
    create(args: {
      data: {
        title: string;
        slug: string;
        shortDescription: string;
        description: string;
        category: string;
        difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
        estimatedDuration: string;
        instructorId: string;
        isPublished: boolean;
        modules: {
          create: Array<{
            title: string;
            description: string;
            position: number;
            lessons: {
              create: Array<{
                title: string;
                description: string;
                lessonType: "READING" | "EXERCISE" | "PROJECT" | "QUIZ";
                durationMinutes: number;
                position: number;
                isPublished: boolean;
                content: string;
              }>;
            };
          }>;
        };
      };
      select: {
        id: true;
        modules: {
          orderBy: { position: "asc" };
          select: {
            lessons: {
              orderBy: { position: "asc" };
              select: { id: true };
            };
          };
        };
      };
    }): Promise<{
      id: string;
      modules: Array<{ lessons: Array<{ id: string }> }>;
    }>;
  };
  enrollment: {
    upsert(args: {
      where: { userId_courseId: { userId: string; courseId: string } };
      create: {
        userId: string;
        courseId: string;
        lastAccessedLessonId: string | null;
        lastAccessedAt: Date;
      };
      update: Record<string, never>;
      select: { id: true };
    }): Promise<{ id: string }>;
  };
  lessonCompletion: {
    upsert(args: {
      where: { enrollmentId_lessonId: { enrollmentId: string; lessonId: string } };
      create: { enrollmentId: string; lessonId: string };
      update: Record<string, never>;
      select: { id: true };
    }): Promise<{ id: string }>;
  };
}

async function resolveUniqueUsername(
  prisma: SeedDemoPrismaLike,
  base: string,
): Promise<string> {
  const existing = await prisma.user.findUnique({
    where: { username: base },
    select: { id: true },
  });
  if (!existing) return base;

  for (let i = 2; i < 100; i += 1) {
    const candidate = `${base}_${i}`;
    const clash = await prisma.user.findUnique({
      where: { username: candidate },
      select: { id: true },
    });
    if (!clash) return candidate;
  }
  throw new Error(`Could not allocate unique username for ${base}.`);
}

async function ensureDemoUser({
  prisma,
  email,
  password,
  role,
  displayName,
  baseUsername,
}: {
  prisma: SeedDemoPrismaLike;
  email: string;
  password: string;
  role: "STUDENT" | "INSTRUCTOR";
  displayName: string;
  baseUsername: string;
}): Promise<{ id: string; created: boolean }> {
  const passwordHash = await hashPassword(password);
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        passwordHash,
        role,
        emailVerified: new Date(),
      },
      select: { id: true },
    });
    return { id: existing.id, created: false };
  }

  const username = await resolveUniqueUsername(prisma, baseUsername);
  const created = await prisma.user.create({
    data: {
      name: displayName,
      username,
      email,
      passwordHash,
      role,
      emailVerified: new Date(),
    },
    select: { id: true },
  });
  return { id: created.id, created: true };
}

export interface SeedDemoResult {
  studentCreated: boolean;
  instructorCreated: boolean;
  coursesCreated: number;
  coursesSkipped: number;
  enrollmentsEnsured: number;
  completionsEnsured: number;
}

/**
 * Safely and idempotently provisions dedicated demo student and instructor
 * accounts along with demo-only courses, enrollments, and progress.
 *
 * Refuses to run if demo credentials are missing or overlap with
 * COURSE_INSTRUCTOR_EMAIL. Never modifies real users or real courses.
 */
export async function seedDemoEnvironment({
  prisma,
  env,
}: {
  prisma: SeedDemoPrismaLike;
  env: Record<string, string | undefined>;
}): Promise<SeedDemoResult> {
  const studentCreds = readDemoCredentials("student", env);
  const instructorCreds = readDemoCredentials("instructor", env);

  if (!studentCreds || !instructorCreds) {
    throw new Error(
      "Demo account environment variables are missing, invalid, or collide with COURSE_INSTRUCTOR_EMAIL. Set distinct DEMO_STUDENT_EMAIL, DEMO_STUDENT_PASSWORD, DEMO_INSTRUCTOR_EMAIL, and DEMO_INSTRUCTOR_PASSWORD before running npm run db:seed:demo.",
    );
  }

  const student = await ensureDemoUser({
    prisma,
    email: studentCreds.email,
    password: studentCreds.password,
    role: "STUDENT",
    displayName: "Demo Student",
    baseUsername: "demo_student",
  });

  const instructor = await ensureDemoUser({
    prisma,
    email: instructorCreds.email,
    password: instructorCreds.password,
    role: "INSTRUCTOR",
    displayName: "Demo Instructor",
    baseUsername: "demo_instructor",
  });

  let coursesCreated = 0;
  let coursesSkipped = 0;
  let enrollmentsEnsured = 0;
  let completionsEnsured = 0;

  for (let idx = 0; idx < DEMO_COURSES.length; idx += 1) {
    const blueprint = DEMO_COURSES[idx];
    const existing = await prisma.course.findUnique({
      where: { slug: blueprint.slug },
      select: {
        id: true,
        instructorId: true,
        modules: {
          orderBy: { position: "asc" },
          select: {
            lessons: {
              orderBy: { position: "asc" },
              select: { id: true },
            },
          },
        },
      },
    });

    if (existing && existing.instructorId !== instructor.id) {
      throw new Error(
        `Demo course slug '${blueprint.slug}' is already owned by another account. Aborting without modifying existing data.`,
      );
    }

    let courseId: string;
    let lessonIds: string[];

    if (existing) {
      coursesSkipped += 1;
      courseId = existing.id;
      lessonIds = existing.modules.flatMap((m) => m.lessons.map((l) => l.id));
    } else {
      const created = await prisma.course.create({
        data: {
          title: blueprint.title,
          slug: blueprint.slug,
          shortDescription: blueprint.shortDescription,
          description: blueprint.description,
          category: blueprint.category,
          difficulty: blueprint.difficulty,
          estimatedDuration: blueprint.estimatedDuration,
          instructorId: instructor.id,
          isPublished: true,
          modules: {
            create: blueprint.modules.map((mod, modIdx) => ({
              title: mod.title,
              description: mod.description,
              position: modIdx + 1,
              lessons: {
                create: mod.lessons.map((lesson, lessonIdx) => ({
                  title: lesson.title,
                  description: lesson.description,
                  lessonType: lesson.lessonType,
                  durationMinutes: lesson.durationMinutes,
                  position: lessonIdx + 1,
                  isPublished: true,
                  content: lesson.content,
                })),
              },
            })),
          },
        },
        select: {
          id: true,
          modules: {
            orderBy: { position: "asc" },
            select: {
              lessons: {
                orderBy: { position: "asc" },
                select: { id: true },
              },
            },
          },
        },
      });
      coursesCreated += 1;
      courseId = created.id;
      lessonIds = created.modules.flatMap((m) => m.lessons.map((l) => l.id));
    }

    // Enroll demo student in each published demo course with sample progress.
    const enrollment = await prisma.enrollment.upsert({
      where: {
        userId_courseId: {
          userId: student.id,
          courseId,
        },
      },
      create: {
        userId: student.id,
        courseId,
        lastAccessedLessonId: lessonIds[Math.min(1, lessonIds.length - 1)] ?? null,
        lastAccessedAt: new Date(),
      },
      update: {},
      select: { id: true },
    });
    enrollmentsEnsured += 1;

    // Mark the first lesson completed on the first course, first on second course for realistic progress.
    const completeCount = idx === 0 ? Math.min(2, lessonIds.length) : Math.min(1, lessonIds.length);
    for (let c = 0; c < completeCount; c += 1) {
      await prisma.lessonCompletion.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId: lessonIds[c],
          },
        },
        create: {
          enrollmentId: enrollment.id,
          lessonId: lessonIds[c],
        },
        update: {},
        select: { id: true },
      });
      completionsEnsured += 1;
    }
  }

  return {
    studentCreated: student.created,
    instructorCreated: instructor.created,
    coursesCreated,
    coursesSkipped,
    enrollmentsEnsured,
    completionsEnsured,
  };
}
