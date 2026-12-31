export type CourseCategory =
  | "Programming"
  | "Web Development"
  | "Artificial Intelligence"
  | "Data Science"
  | "Mathematics"
  | "Other";

export type CourseCategoryFilter = "All" | CourseCategory;

export type CourseDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type CourseDifficultyFilter = "All" | CourseDifficulty;

export type CourseSortOption = "newest" | "title";

export type CourseCoverTone = "burgundy" | "wine" | "rose" | "blush" | "scholar" | "plum";

export type CourseLessonType = "reading" | "exercise" | "project" | "quiz";

export interface CourseLesson {
  id: string;
  title: string;
  description?: string | null;
  durationMinutes: number;
  type: CourseLessonType;
  position?: number;
}

export interface CourseModule {
  id: string;
  title: string;
  summary: string;
  position?: number;
  lessons: readonly CourseLesson[];
}

export interface CourseInstructor {
  name: string;
  role: string;
  bio: string;
}

export interface CourseInstructorSummary {
  name: string;
  username: string;
  image: string | null;
}

export interface CourseSummary {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  category: string;
  difficulty: CourseDifficulty;
  difficultyDb: CourseDifficultyDb;
  thumbnail: string | null;
  estimatedDuration: string;
  instructor: CourseInstructorSummary;
  moduleCount: number;
  lessonCount: number;
  coverTone: CourseCoverTone;
  coverCode: string;
  createdAt: Date;
}

export interface CourseDetail extends CourseSummary {
  description: string;
  instructorId: string;
  modules: readonly CourseModule[];
}

export interface CourseQueryParams {
  q: string;
  category: CourseCategoryFilter;
  difficulty: CourseDifficultyFilter;
  sort: CourseSortOption;
  page: number;
}

export interface CourseCatalogResult {
  courses: CourseSummary[];
  featuredCourse: CourseSummary | null;
  totalCount: number;
  publishedTotalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  hasLoadError: boolean;
}

export interface SampleCourse {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  overview: string;
  category: CourseCategory;
  difficulty: CourseDifficulty;
  instructor: CourseInstructor;
  lessonCount: number;
  durationLabel: string;
  coverTone: CourseCoverTone;
  coverCode: string;
  featured?: boolean;
  tags: readonly string[];
  learningOutcomes: readonly string[];
  modules: readonly CourseModule[];
}

/**
 * Database-aligned types matching Prisma Course, CourseModule, and Lesson models.
 * Ready for Phase 2 queries without disturbing existing sample-course UI types.
 */
export type CourseDifficultyDb = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";

export type LessonTypeDb = "READING" | "EXERCISE" | "PROJECT" | "QUIZ";

export interface LessonRecord {
  id: string;
  moduleId: string;
  title: string;
  description: string | null;
  content: string | null;
  lessonType: LessonTypeDb;
  durationMinutes: number;
  position: number;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CourseModuleRecord {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  position: number;
  createdAt: Date;
  updatedAt: Date;
  lessons?: LessonRecord[];
}

export interface CourseRecord {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  category: string;
  difficulty: CourseDifficultyDb;
  thumbnail: string | null;
  estimatedDuration: string;
  instructorId: string;
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
  instructor?: {
    id: string;
    name: string;
    username: string;
    image: string | null;
  };
  modules?: CourseModuleRecord[];
}
