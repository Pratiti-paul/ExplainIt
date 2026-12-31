import type { CourseDifficultyDb } from "./types.ts";

export interface InstructorCourseAnalyticsRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: CourseDifficultyDb;
  isPublished: boolean;
  moduleCount: number;
  publishedLessonCount: number;
  draftLessonCount: number;
  enrollmentCount: number;
  completedCount: number;
  averageCompletionPercent: number | null;
  updatedAt: Date;
}

export interface InstructorAnalyticsSummary {
  totalCourses: number;
  publishedCourses: number;
  totalEnrollments: number;
  uniqueStudents: number;
  completedEnrollments: number;
  averageCompletionPercent: number | null;
}

export interface RawAnalyticsCourseInput {
  id: string;
  slug: string;
  title: string;
  category: string;
  difficulty: CourseDifficultyDb;
  isPublished: boolean;
  moduleCount: number;
  publishedLessonIds: readonly string[];
  draftLessonCount: number;
  updatedAt: Date;
  enrollments: ReadonlyArray<{
    id: string;
    userId: string;
    completedAt: Date | null;
    completedLessonIds: readonly string[];
  }>;
}

/**
 * Pure aggregation helper for instructor dashboard & analytics metrics.
 * Counts only completions belonging to currently published lessons so progress
 * percentages always stay accurate within 0..100%.
 */
export function computeInstructorCourseAnalytics(
  rawCourses: readonly RawAnalyticsCourseInput[],
): {
  summary: InstructorAnalyticsSummary;
  courses: InstructorCourseAnalyticsRow[];
} {
  const uniqueStudentIds = new Set<string>();
  let totalEnrollments = 0;
  let completedEnrollments = 0;
  let completionPercentSum = 0;
  let completionPercentCount = 0;

  const courses: InstructorCourseAnalyticsRow[] = rawCourses.map((course) => {
    const publishedSet = new Set(course.publishedLessonIds);
    const publishedLessonCount = publishedSet.size;
    let courseCompletedCount = 0;
    let coursePercentSum = 0;

    for (const enrollment of course.enrollments) {
      uniqueStudentIds.add(enrollment.userId);
      totalEnrollments += 1;

      if (enrollment.completedAt) {
        courseCompletedCount += 1;
        completedEnrollments += 1;
      }

      if (publishedLessonCount > 0) {
        let matched = 0;
        for (const lessonId of enrollment.completedLessonIds) {
          if (publishedSet.has(lessonId)) matched += 1;
        }
        const pct = Math.min(
          100,
          Math.round((matched / publishedLessonCount) * 100),
        );
        coursePercentSum += pct;
        completionPercentSum += pct;
        completionPercentCount += 1;
      }
    }

    const enrollmentCount = course.enrollments.length;
    const averageCompletionPercent =
      enrollmentCount > 0 && publishedLessonCount > 0
        ? Math.round(coursePercentSum / enrollmentCount)
        : null;

    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      category: course.category,
      difficulty: course.difficulty,
      isPublished: course.isPublished,
      moduleCount: course.moduleCount,
      publishedLessonCount,
      draftLessonCount: course.draftLessonCount,
      enrollmentCount,
      completedCount: courseCompletedCount,
      averageCompletionPercent,
      updatedAt: course.updatedAt,
    };
  });

  courses.sort((a, b) => {
    if (b.enrollmentCount !== a.enrollmentCount) {
      return b.enrollmentCount - a.enrollmentCount;
    }
    return b.updatedAt.getTime() - a.updatedAt.getTime();
  });

  return {
    summary: {
      totalCourses: rawCourses.length,
      publishedCourses: rawCourses.filter((c) => c.isPublished).length,
      totalEnrollments,
      uniqueStudents: uniqueStudentIds.size,
      completedEnrollments,
      averageCompletionPercent:
        completionPercentCount > 0
          ? Math.round(completionPercentSum / completionPercentCount)
          : null,
    },
    courses,
  };
}
