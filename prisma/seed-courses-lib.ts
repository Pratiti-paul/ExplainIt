import type {
  CourseDifficulty,
  CourseDifficultyDb,
  CourseLessonType,
  LessonTypeDb,
  SampleCourse,
} from "../src/features/courses/types.ts";

export const DIFFICULTY_MAP: Record<CourseDifficulty, CourseDifficultyDb> = {
  Beginner: "BEGINNER",
  Intermediate: "INTERMEDIATE",
  Advanced: "ADVANCED",
};

export const LESSON_TYPE_MAP: Record<CourseLessonType, LessonTypeDb> = {
  reading: "READING",
  exercise: "EXERCISE",
  project: "PROJECT",
  quiz: "QUIZ",
};

export function mapDifficultyToDb(difficulty: CourseDifficulty): CourseDifficultyDb {
  return DIFFICULTY_MAP[difficulty];
}

export function mapLessonTypeToDb(type: CourseLessonType): LessonTypeDb {
  return LESSON_TYPE_MAP[type];
}

const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Resolves and validates COURSE_INSTRUCTOR_EMAIL from the environment.
 * Throws a clear, actionable error without printing secret values.
 */
export function resolveInstructorEmail(
  env: Record<string, string | undefined> = process.env,
): string {
  const raw = env.COURSE_INSTRUCTOR_EMAIL?.trim().toLowerCase() ?? "";

  if (!raw) {
    throw new Error(
      "Missing COURSE_INSTRUCTOR_EMAIL environment variable. Set COURSE_INSTRUCTOR_EMAIL in .env to the email of an existing ExplainIt user account before running npm run db:seed:courses.",
    );
  }

  if (!SIMPLE_EMAIL_PATTERN.test(raw)) {
    throw new Error(
      "Invalid COURSE_INSTRUCTOR_EMAIL format. Please provide a valid email address matching an existing ExplainIt user account.",
    );
  }

  return raw;
}

export interface LessonCreateSeed {
  title: string;
  description: null;
  content: null;
  lessonType: LessonTypeDb;
  durationMinutes: number;
  position: number;
  isPublished: false;
}

export interface ModuleCreateSeed {
  title: string;
  description: string | null;
  position: number;
  lessons: { create: LessonCreateSeed[] };
}

export interface CourseCreateSeed {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: CourseDifficultyDb;
  thumbnail: null;
  estimatedDuration: string;
  instructorId: string;
  isPublished: false;
  modules: { create: ModuleCreateSeed[] };
}

/**
 * Converts a sample course definition into a draft-only Prisma create payload.
 * Preserves curriculum ordering via 1-based position fields and sets
 * isPublished = false on both Course and Lesson records.
 */
export function buildCourseSeedPayload(
  course: SampleCourse,
  instructorId: string,
): CourseCreateSeed {
  return {
    title: course.title,
    slug: course.slug,
    shortDescription: course.shortDescription,
    description: course.overview,
    category: course.category,
    difficulty: mapDifficultyToDb(course.difficulty),
    thumbnail: null,
    estimatedDuration: course.durationLabel,
    instructorId,
    isPublished: false,
    modules: {
      create: course.modules.map((mod, moduleIndex) => ({
        title: mod.title,
        description: mod.summary.trim() || null,
        position: moduleIndex + 1,
        lessons: {
          create: mod.lessons.map((lesson, lessonIndex) => ({
            title: lesson.title,
            description: null,
            content: null,
            lessonType: mapLessonTypeToDb(lesson.type),
            durationMinutes: lesson.durationMinutes,
            position: lessonIndex + 1,
            isPublished: false,
          })),
        },
      })),
    },
  };
}

export interface SeedCoursesPrismaClientLike {
  user: {
    findUnique: (args: {
      where: { email: string };
      select: { id: true; username: true };
    }) => Promise<{ id: string; username: string } | null>;
  };
  $transaction: <T>(
    fn: (tx: {
      course: {
        findUnique: (args: {
          where: { slug: string };
          select: { id: true };
        }) => Promise<{ id: string } | null>;
        create: (args: { data: CourseCreateSeed }) => Promise<{ id: string }>;
      };
    }) => Promise<T>,
  ) => Promise<T>;
}

export interface SeedCoursesResult {
  instructorUsername: string;
  coursesCreated: number;
  coursesSkipped: number;
  modulesCreated: number;
  lessonsCreated: number;
  createdSlugs: string[];
  skippedSlugs: string[];
}

/**
 * Idempotently seeds the initial sample courses into PostgreSQL.
 * - Resolves instructor solely from COURSE_INSTRUCTOR_EMAIL.
 * - Never creates or modifies User records.
 * - Skips any course whose unique slug already exists (never overwrites edits).
 * - Creates every new course and lesson with isPublished = false.
 */
export async function seedInitialCourses({
  prisma,
  courses,
  env = process.env,
}: {
  prisma: SeedCoursesPrismaClientLike;
  courses: readonly SampleCourse[];
  env?: Record<string, string | undefined>;
}): Promise<SeedCoursesResult> {
  const instructorEmail = resolveInstructorEmail(env);

  const instructor = await prisma.user.findUnique({
    where: { email: instructorEmail },
    select: { id: true, username: true },
  });

  if (!instructor) {
    throw new Error(
      "No ExplainIt user account matches COURSE_INSTRUCTOR_EMAIL. Sign up first or update COURSE_INSTRUCTOR_EMAIL in .env to an existing registered user email. No instructor account was created.",
    );
  }

  let coursesCreated = 0;
  let coursesSkipped = 0;
  let modulesCreated = 0;
  let lessonsCreated = 0;
  const createdSlugs: string[] = [];
  const skippedSlugs: string[] = [];

  for (const course of courses) {
    const payload = buildCourseSeedPayload(course, instructor.id);

    const created = await prisma.$transaction(async (tx) => {
      const existing = await tx.course.findUnique({
        where: { slug: course.slug },
        select: { id: true },
      });
      if (existing) return false;

      await tx.course.create({ data: payload });
      return true;
    });

    if (created) {
      coursesCreated += 1;
      modulesCreated += payload.modules.create.length;
      lessonsCreated += payload.modules.create.reduce(
        (sum, mod) => sum + mod.lessons.create.length,
        0,
      );
      createdSlugs.push(course.slug);
    } else {
      coursesSkipped += 1;
      skippedSlugs.push(course.slug);
    }
  }

  return {
    instructorUsername: instructor.username,
    coursesCreated,
    coursesSkipped,
    modulesCreated,
    lessonsCreated,
    createdSlugs,
    skippedSlugs,
  };
}
