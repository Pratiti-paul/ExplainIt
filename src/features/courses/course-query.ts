import type {
  CourseCategoryFilter,
  CourseCoverTone,
  CourseDetail,
  CourseDifficulty,
  CourseDifficultyDb,
  CourseDifficultyFilter,
  CourseLessonType,
  CourseQueryParams,
  CourseSortOption,
  CourseSummary,
  LessonTypeDb,
} from "./types.ts";

export const COURSE_PAGE_SIZE = 9;
export const COURSE_MAX_SEARCH_CHARS = 120;

export const COURSE_CATEGORY_FILTERS: readonly CourseCategoryFilter[] = [
  "All",
  "Programming",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Mathematics",
  "Other",
] as const;

export const COURSE_DIFFICULTY_FILTERS: readonly CourseDifficultyFilter[] = [
  "All",
  "Beginner",
  "Intermediate",
  "Advanced",
] as const;

export const COURSE_SORT_OPTIONS: readonly {
  value: CourseSortOption;
  label: string;
}[] = [
  { value: "newest", label: "Newest" },
  { value: "title", label: "Title A–Z" },
] as const;

const DIFFICULTY_FROM_DB: Record<CourseDifficultyDb, CourseDifficulty> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

const DIFFICULTY_TO_DB: Record<CourseDifficulty, CourseDifficultyDb> = {
  Beginner: "BEGINNER",
  Intermediate: "INTERMEDIATE",
  Advanced: "ADVANCED",
};

const LESSON_TYPE_FROM_DB: Record<LessonTypeDb, CourseLessonType> = {
  READING: "reading",
  EXERCISE: "exercise",
  PROJECT: "project",
  QUIZ: "quiz",
};

export function mapDifficultyFromDb(difficulty: CourseDifficultyDb): CourseDifficulty {
  return DIFFICULTY_FROM_DB[difficulty];
}

export function mapDifficultyToDb(difficulty: CourseDifficulty): CourseDifficultyDb {
  return DIFFICULTY_TO_DB[difficulty];
}

export function mapLessonTypeFromDb(lessonType: LessonTypeDb): CourseLessonType {
  return LESSON_TYPE_FROM_DB[lessonType];
}

export function deriveCoverTone(category: string): CourseCoverTone {
  switch (category.trim().toLowerCase()) {
    case "programming":
      return "burgundy";
    case "web development":
      return "scholar";
    case "artificial intelligence":
      return "rose";
    case "data science":
      return "plum";
    case "mathematics":
      return "blush";
    default:
      return "wine";
  }
}

export function deriveCoverCode(category: string, slug: string): string {
  switch (category.trim().toLowerCase()) {
    case "programming":
      return slug.includes("python") ? "PY" : "CS";
    case "web development":
      return "WEB";
    case "artificial intelligence":
      return "AI";
    case "data science":
      return slug.includes("database") ? "DB" : "DS";
    case "mathematics":
      return "MTH";
    default:
      return slug.slice(0, 3).toUpperCase() || "CRS";
  }
}

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

/**
 * Parses and validates URL search parameters for /courses discovery.
 * Deliberately ignores any untrusted publication/draft query flags.
 */
export function parseCourseQueryParams(
  raw: Record<string, string | string[] | undefined>,
): CourseQueryParams {
  const rawQuery = (firstParam(raw.q) ?? "").trim();
  const q = rawQuery.slice(0, COURSE_MAX_SEARCH_CHARS);

  const rawCategory = firstParam(raw.category)?.trim();
  const category = COURSE_CATEGORY_FILTERS.find(
    (item) => item.toLowerCase() === rawCategory?.toLowerCase(),
  ) ?? "All";

  const rawDifficulty = firstParam(raw.difficulty)?.trim();
  const difficulty = COURSE_DIFFICULTY_FILTERS.find(
    (item) => item.toLowerCase() === rawDifficulty?.toLowerCase(),
  ) ?? "All";

  const rawSort = firstParam(raw.sort)?.trim().toLowerCase();
  const sort: CourseSortOption = rawSort === "title" ? "title" : "newest";

  const rawPage = Number(firstParam(raw.page));
  const page =
    Number.isFinite(rawPage) && Number.isInteger(rawPage) && rawPage >= 1
      ? Math.min(rawPage, 1000)
      : 1;

  return { q, category, difficulty, sort, page };
}

export function buildCoursesUrl(
  params: Partial<CourseQueryParams>,
): string {
  const search = new URLSearchParams();
  const q = params.q?.trim();
  if (q) search.set("q", q);
  if (params.category && params.category !== "All") {
    search.set("category", params.category);
  }
  if (params.difficulty && params.difficulty !== "All") {
    search.set("difficulty", params.difficulty);
  }
  if (params.sort && params.sort !== "newest") {
    search.set("sort", params.sort);
  }
  if (params.page && params.page > 1) {
    search.set("page", String(params.page));
  }

  const queryString = search.toString();
  return queryString ? `/courses?${queryString}` : "/courses";
}

export function hasActiveCourseFilters(params: CourseQueryParams): boolean {
  return (
    params.q.trim().length > 0 ||
    params.category !== "All" ||
    params.difficulty !== "All"
  );
}

/**
 * Builds the Prisma `where` clause for published course discovery.
 * `isPublished: true` is unconditionally enforced and cannot be overridden.
 */
export function buildPublishedCourseWhere(params: CourseQueryParams) {
  const conditions: Record<string, unknown>[] = [{ isPublished: true }];

  if (params.category !== "All") {
    conditions.push({ category: params.category });
  }

  if (params.difficulty !== "All") {
    conditions.push({ difficulty: mapDifficultyToDb(params.difficulty) });
  }

  const query = params.q.trim();
  if (query.length > 0) {
    conditions.push({
      OR: [
        { title: { contains: query, mode: "insensitive" } },
        { shortDescription: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
        { category: { contains: query, mode: "insensitive" } },
        { instructor: { name: { contains: query, mode: "insensitive" } } },
        { instructor: { username: { contains: query, mode: "insensitive" } } },
      ],
    });
  }

  return conditions.length === 1 ? conditions[0] : { AND: conditions };
}

export function buildCourseOrderBy(sort: CourseSortOption) {
  if (sort === "title") {
    return [{ title: "asc" as const }, { createdAt: "desc" as const }];
  }
  return [{ createdAt: "desc" as const }, { title: "asc" as const }];
}

export interface RawCourseSummaryRecord {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  category: string;
  difficulty: CourseDifficultyDb;
  thumbnail: string | null;
  estimatedDuration: string;
  createdAt: Date;
  instructor: {
    name: string;
    username: string;
    image: string | null;
  };
  modules: Array<{
    _count: { lessons: number };
  }>;
}

export interface RawCourseDetailRecord {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: CourseDifficultyDb;
  thumbnail: string | null;
  estimatedDuration: string;
  instructorId: string;
  createdAt: Date;
  instructor: {
    name: string;
    username: string;
    image: string | null;
  };
  modules: Array<{
    id: string;
    title: string;
    description: string | null;
    position: number;
    lessons: Array<{
      id: string;
      title: string;
      description: string | null;
      lessonType: LessonTypeDb;
      durationMinutes: number;
      position: number;
    }>;
  }>;
}

export function mapCourseSummaryRecord(
  record: RawCourseSummaryRecord,
): CourseSummary {
  const lessonCount = record.modules.reduce(
    (total, mod) => total + mod._count.lessons,
    0,
  );

  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    shortDescription: record.shortDescription,
    category: record.category,
    difficulty: mapDifficultyFromDb(record.difficulty),
    difficultyDb: record.difficulty,
    thumbnail: record.thumbnail,
    estimatedDuration: record.estimatedDuration,
    instructor: {
      name: record.instructor.name,
      username: record.instructor.username,
      image: record.instructor.image,
    },
    moduleCount: record.modules.length,
    lessonCount,
    coverTone: deriveCoverTone(record.category),
    coverCode: deriveCoverCode(record.category, record.slug),
    createdAt: record.createdAt,
  };
}

export function mapCourseDetailRecord(
  record: RawCourseDetailRecord,
): CourseDetail {
  const sortedModules = [...record.modules]
    .sort((a, b) => a.position - b.position)
    .map((mod) => ({
      id: mod.id,
      title: mod.title,
      summary: mod.description ?? "",
      position: mod.position,
      lessons: [...mod.lessons]
        .sort((a, b) => a.position - b.position)
        .map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          durationMinutes: lesson.durationMinutes,
          type: mapLessonTypeFromDb(lesson.lessonType),
          position: lesson.position,
        })),
    }));

  const lessonCount = sortedModules.reduce(
    (total, mod) => total + mod.lessons.length,
    0,
  );

  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    shortDescription: record.shortDescription,
    description: record.description,
    category: record.category,
    difficulty: mapDifficultyFromDb(record.difficulty),
    difficultyDb: record.difficulty,
    thumbnail: record.thumbnail,
    estimatedDuration: record.estimatedDuration,
    instructorId: record.instructorId,
    instructor: {
      name: record.instructor.name,
      username: record.instructor.username,
      image: record.instructor.image,
    },
    moduleCount: sortedModules.length,
    lessonCount,
    coverTone: deriveCoverTone(record.category),
    coverCode: deriveCoverCode(record.category, record.slug),
    createdAt: record.createdAt,
    modules: sortedModules,
  };
}
