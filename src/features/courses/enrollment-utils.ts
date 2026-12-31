export interface CourseProgressSummary {
  completedCount: number;
  totalPublishedCount: number;
  percentage: number;
  isComplete: boolean;
}

/**
 * Calculates course completion strictly across currently published lessons.
 * Completed IDs belonging to draft/removed lessons are ignored so progress
 * never exceeds 100% or leaks unpublished content.
 */
export function calculateCourseProgress(
  publishedLessonIds: readonly string[],
  completedLessonIds: ReadonlySet<string>,
): CourseProgressSummary {
  const publishedSet = new Set(publishedLessonIds);
  const totalPublishedCount = publishedSet.size;

  if (totalPublishedCount === 0) {
    return {
      completedCount: 0,
      totalPublishedCount: 0,
      percentage: 0,
      isComplete: false,
    };
  }

  let completedCount = 0;
  for (const id of publishedSet) {
    if (completedLessonIds.has(id)) {
      completedCount += 1;
    }
  }

  const percentage = Math.round((completedCount / totalPublishedCount) * 100);
  return {
    completedCount,
    totalPublishedCount,
    percentage,
    isComplete: completedCount === totalPublishedCount,
  };
}

/**
 * Resolves which published lesson a learner should open when clicking
 * Continue Learning: last accessed published lesson -> first incomplete -> first.
 */
export function resolveResumeLessonId(
  orderedPublishedLessonIds: readonly string[],
  lastAccessedLessonId: string | null | undefined,
  completedLessonIds: ReadonlySet<string>,
): string | null {
  if (orderedPublishedLessonIds.length === 0) return null;

  if (
    lastAccessedLessonId &&
    orderedPublishedLessonIds.includes(lastAccessedLessonId)
  ) {
    return lastAccessedLessonId;
  }

  const firstUncompleted = orderedPublishedLessonIds.find(
    (id) => !completedLessonIds.has(id),
  );
  return firstUncompleted ?? orderedPublishedLessonIds[0];
}

export interface AdjacentLessonLink {
  id: string;
  title: string;
}

export function getAdjacentLessons(
  orderedLessons: readonly AdjacentLessonLink[],
  currentLessonId: string,
): {
  previous: AdjacentLessonLink | null;
  next: AdjacentLessonLink | null;
} {
  const index = orderedLessons.findIndex((item) => item.id === currentLessonId);
  if (index === -1) {
    return { previous: null, next: null };
  }
  return {
    previous: index > 0 ? orderedLessons[index - 1] : null,
    next: index < orderedLessons.length - 1 ? orderedLessons[index + 1] : null,
  };
}
