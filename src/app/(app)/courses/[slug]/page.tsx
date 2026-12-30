import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card } from "@/components/ui";
import {
  CourseCover,
  CourseCurriculum,
  CourseEnrollmentPanel,
} from "@/features/courses/components";
import { getPublishedCourseBySlug } from "@/features/courses/queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CourseDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const course = await getPublishedCourseBySlug(slug);
  if (!course) {
    return { title: "Course Not Found" };
  }
  return {
    title: course.title,
    description: course.shortDescription,
  };
}

export default async function CourseDetailPage({
  params,
}: CourseDetailPageProps) {
  const { slug } = await params;
  await requireAuthenticatedUser(`/courses/${slug}`);

  const course = await getPublishedCourseBySlug(slug);
  if (!course) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Back navigation breadcrumb */}
      <nav
        aria-label="Course breadcrumb"
        className="flex items-center gap-2 text-caption text-ink-muted"
      >
        <Link
          href="/courses"
          className="font-medium text-primary transition-colors hover:text-secondary"
        >
          &larr; Explore Courses
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink-subtle">{course.title}</span>
      </nav>

      {/* Course header hero */}
      <section className="overflow-hidden rounded-2xl border border-border bg-surface-elevated shadow-card">
        <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="blush">{course.category}</Badge>
              <Badge variant="outline">{course.difficulty}</Badge>
            </div>

            <h1 className="font-display text-display-lg font-bold leading-tight text-ink-heading">
              {course.title}
            </h1>
            <p className="max-w-2xl text-body leading-relaxed text-ink-muted">
              {course.shortDescription}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border-subtle pt-4 text-caption text-ink-muted">
              <span className="font-medium text-ink-heading">
                {course.instructor.name}
                <span className="ms-1.5 font-mono text-[0.6875rem] font-normal text-ink-subtle">
                  @{course.instructor.username}
                </span>
              </span>
              <span className="font-mono">
                {course.lessonCount}{" "}
                {course.lessonCount === 1 ? "lesson" : "lessons"}
              </span>
              <span className="font-mono">{course.estimatedDuration}</span>
              <span className="font-mono">
                {course.moduleCount}{" "}
                {course.moduleCount === 1 ? "module" : "modules"}
              </span>
            </div>
          </div>

          <div className="p-4 pt-0 sm:p-6 sm:pt-0 lg:p-6">
            <CourseCover
              tone={course.coverTone}
              code={course.coverCode}
              title={course.title}
              thumbnail={course.thumbnail}
              size="featured"
              className="h-full"
            />
          </div>
        </div>
      </section>

      {/* Main content + sidebar enrolment panel */}
      <div className="grid gap-8 lg:grid-cols-[1fr_21rem] lg:items-start">
        <div className="flex flex-col gap-8">
          {/* Course overview */}
          <section
            aria-labelledby="overview-heading"
            className="flex flex-col gap-3"
          >
            <h2
              id="overview-heading"
              className="font-display text-display-md font-bold text-ink-heading"
            >
              Course Overview
            </h2>
            <p className="max-w-3xl whitespace-pre-line text-body leading-relaxed text-ink">
              {course.description}
            </p>
          </section>

          {/* Course curriculum */}
          <section
            aria-labelledby="curriculum-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2
                id="curriculum-heading"
                className="font-display text-display-md font-bold text-ink-heading"
              >
                Course Curriculum
              </h2>
              <span className="font-mono text-caption text-ink-subtle">
                {course.moduleCount}{" "}
                {course.moduleCount === 1 ? "module" : "modules"} &middot;{" "}
                {course.lessonCount}{" "}
                {course.lessonCount === 1 ? "lesson" : "lessons"} &middot;{" "}
                {course.estimatedDuration}
              </span>
            </div>

            {course.modules.length > 0 ? (
              <CourseCurriculum modules={course.modules} />
            ) : (
              <Card variant="subtle" className="p-6 text-center">
                <p className="font-display text-[1.0625rem] font-bold text-ink-heading">
                  Curriculum coming soon
                </p>
                <p className="mt-1 text-caption text-ink-muted">
                  Modules and lessons for this course will appear once
                  published.
                </p>
              </Card>
            )}
          </section>

          {/* Instructor information */}
          <section
            aria-labelledby="instructor-heading"
            className="flex flex-col gap-4"
          >
            <h2
              id="instructor-heading"
              className="font-display text-display-md font-bold text-ink-heading"
            >
              Instructor
            </h2>
            <Card className="p-5 sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar
                  name={course.instructor.name}
                  src={course.instructor.image ?? undefined}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-display-sm font-bold text-ink-heading">
                    {course.instructor.name}
                  </h3>
                  <p className="font-mono text-caption text-secondary">
                    @{course.instructor.username}
                  </p>
                </div>
              </div>
            </Card>
          </section>
        </div>

        {/* Sticky enrolment CTA & empty-state course progress */}
        <aside
          aria-label="Course enrolment and progress"
          className="lg:sticky lg:top-24"
        >
          <CourseEnrollmentPanel
            courseTitle={course.title}
            difficulty={course.difficulty}
            durationLabel={course.estimatedDuration}
            lessonCount={course.lessonCount}
          />
        </aside>
      </div>
    </div>
  );
}
