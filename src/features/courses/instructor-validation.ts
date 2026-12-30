import { z } from "zod";
import type { CourseDifficultyDb, LessonTypeDb } from "./types.ts";

export const INSTRUCTOR_COURSE_CATEGORIES = [
  "Programming",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Mathematics",
  "Other",
] as const;

export const INSTRUCTOR_COURSE_DIFFICULTIES: readonly CourseDifficultyDb[] = [
  "BEGINNER",
  "INTERMEDIATE",
  "ADVANCED",
] as const;

export const INSTRUCTOR_LESSON_TYPES: readonly LessonTypeDb[] = [
  "READING",
  "EXERCISE",
  "PROJECT",
  "QUIZ",
] as const;

export function isValidThumbnailUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function slugifyCourseTitle(title: string): string {
  const base = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return base || "course";
}

/**
 * Resolves a unique URL-safe course slug against an existing set of slugs.
 */
export function resolveUniqueCourseSlug(
  title: string,
  existingSlugs: ReadonlySet<string>,
): string {
  const base = slugifyCourseTitle(title);
  if (!existingSlugs.has(base)) return base;

  let suffix = 2;
  while (existingSlugs.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

const courseBaseFields = {
  title: z
    .string()
    .trim()
    .min(3, "Course title must be at least 3 characters.")
    .max(150, "Course title must be 150 characters or fewer."),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters.")
    .max(280, "Short description must be 280 characters or fewer."),
  description: z
    .string()
    .trim()
    .min(20, "Full description must be at least 20 characters.")
    .max(10_000, "Full description must be 10,000 characters or fewer."),
  category: z.enum(INSTRUCTOR_COURSE_CATEGORIES, {
    errorMap: () => ({ message: "Please select a valid category." }),
  }),
  difficulty: z.enum(["BEGINNER", "INTERMEDIATE", "ADVANCED"], {
    errorMap: () => ({ message: "Please select a valid difficulty level." }),
  }),
  estimatedDuration: z
    .string()
    .trim()
    .min(2, "Estimated duration is required (for example, '12 hours').")
    .max(60, "Estimated duration must be 60 characters or fewer."),
  thumbnail: z
    .string()
    .trim()
    .max(500, "Thumbnail URL must be 500 characters or fewer.")
    .refine(
      isValidThumbnailUrl,
      "Thumbnail must be a valid http(s) URL or relative path starting with '/'.",
    )
    .optional(),
};

export const createCourseSchema = z.object(courseBaseFields);

export const updateCourseSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
  ...courseBaseFields,
});

export const courseIdSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
});

export const createModuleSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
  title: z
    .string()
    .trim()
    .min(2, "Module title must be at least 2 characters.")
    .max(160, "Module title must be 160 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2_000, "Module description must be 2,000 characters or fewer.")
    .optional(),
});

export const updateModuleSchema = z.object({
  moduleId: z.string().trim().min(1, "Module ID is required."),
  title: z
    .string()
    .trim()
    .min(2, "Module title must be at least 2 characters.")
    .max(160, "Module title must be 160 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2_000, "Module description must be 2,000 characters or fewer.")
    .optional(),
});

export const deleteModuleSchema = z.object({
  moduleId: z.string().trim().min(1, "Module ID is required."),
});

export const reorderModulesSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required."),
  orderedModuleIds: z
    .array(z.string().trim().min(1))
    .min(1, "At least one module is required to reorder."),
});

const lessonBaseFields = {
  title: z
    .string()
    .trim()
    .min(2, "Lesson title must be at least 2 characters.")
    .max(180, "Lesson title must be 180 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(2_000, "Lesson description must be 2,000 characters or fewer.")
    .optional(),
  content: z
    .string()
    .trim()
    .max(50_000, "Lesson content must be 50,000 characters or fewer.")
    .optional(),
  lessonType: z.enum(["READING", "EXERCISE", "PROJECT", "QUIZ"], {
    errorMap: () => ({ message: "Please select a valid lesson type." }),
  }),
  durationMinutes: z.coerce
    .number()
    .int("Duration must be a whole number of minutes.")
    .min(1, "Duration must be at least 1 minute.")
    .max(600, "Duration must be 600 minutes or fewer."),
  isPublished: z.boolean().optional(),
};

export const createLessonSchema = z.object({
  moduleId: z.string().trim().min(1, "Module ID is required."),
  ...lessonBaseFields,
});

export const updateLessonSchema = z.object({
  lessonId: z.string().trim().min(1, "Lesson ID is required."),
  ...lessonBaseFields,
});

export const deleteLessonSchema = z.object({
  lessonId: z.string().trim().min(1, "Lesson ID is required."),
});

export const reorderLessonsSchema = z.object({
  moduleId: z.string().trim().min(1, "Module ID is required."),
  orderedLessonIds: z
    .array(z.string().trim().min(1))
    .min(1, "At least one lesson is required to reorder."),
});

export interface PublishValidationTarget {
  title: string;
  shortDescription: string;
  description: string;
  modules: Array<{
    title: string;
    lessons: Array<{
      title: string;
      durationMinutes: number;
      isPublished: boolean;
    }>;
  }>;
}

export interface PublishValidationResult {
  ready: boolean;
  errors: string[];
  totalModules: number;
  totalLessons: number;
  publishedLessons: number;
  draftLessons: number;
}

/**
 * Validates whether a course meets all publishing requirements.
 * Note: draft lessons remain drafts and are NOT auto-published.
 */
export function validateCourseForPublish(
  course: PublishValidationTarget,
): PublishValidationResult {
  const errors: string[] = [];

  if (course.title.trim().length < 3) {
    errors.push("Add a course title (at least 3 characters).");
  }
  if (course.shortDescription.trim().length < 10) {
    errors.push("Add a short description (at least 10 characters).");
  }
  if (course.description.trim().length < 20) {
    errors.push("Add a full course description (at least 20 characters).");
  }

  const totalModules = course.modules.length;
  if (totalModules < 1) {
    errors.push("Add at least one module before publishing.");
  }

  let totalLessons = 0;
  let publishedLessons = 0;
  let hasInvalidLesson = false;

  for (const mod of course.modules) {
    for (const lesson of mod.lessons) {
      totalLessons += 1;
      if (lesson.isPublished) publishedLessons += 1;
      if (lesson.title.trim().length < 2 || lesson.durationMinutes < 1) {
        hasInvalidLesson = true;
      }
    }
  }

  if (totalLessons < 1) {
    errors.push("Add at least one lesson before publishing.");
  }
  if (hasInvalidLesson) {
    errors.push(
      "Every lesson must have a valid title and duration of at least 1 minute.",
    );
  }

  return {
    ready: errors.length === 0,
    errors,
    totalModules,
    totalLessons,
    publishedLessons,
    draftLessons: Math.max(0, totalLessons - publishedLessons),
  };
}

export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type CreateModuleInput = z.infer<typeof createModuleSchema>;
export type UpdateModuleInput = z.infer<typeof updateModuleSchema>;
export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;

export interface InstructorActionResult<T extends object = object> {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  data?: T;
}

export function extractZodFieldErrors(
  issues: readonly z.ZodIssue[],
): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
