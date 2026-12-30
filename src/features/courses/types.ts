export type CourseCategory =
  | "Programming"
  | "Web Development"
  | "Artificial Intelligence"
  | "Data Science"
  | "Mathematics"
  | "Other";

export type CourseCategoryFilter = "All" | CourseCategory;

export type CourseDifficulty = "Beginner" | "Intermediate" | "Advanced";

export type CourseCoverTone = "burgundy" | "wine" | "rose" | "blush" | "scholar" | "plum";

export type CourseLessonType = "reading" | "exercise" | "project" | "quiz";

export interface CourseLesson {
  id: string;
  title: string;
  durationMinutes: number;
  type: CourseLessonType;
}

export interface CourseModule {
  id: string;
  title: string;
  summary: string;
  lessons: readonly CourseLesson[];
}

export interface CourseInstructor {
  name: string;
  role: string;
  bio: string;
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
