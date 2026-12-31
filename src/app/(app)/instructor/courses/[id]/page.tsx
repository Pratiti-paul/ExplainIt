import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui";
import {
  CourseForm,
  CoursePublishCard,
  CurriculumManager,
} from "@/features/courses/components/instructor";
import { getInstructorCourseById } from "@/features/courses/instructor-service";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";

export const metadata: Metadata = {
  title: "Manage Course",
};

export const dynamic = "force-dynamic";

interface ManageCoursePageProps {
  params: Promise<{ id: string }>;
}

export default async function ManageInstructorCoursePage({
  params,
}: ManageCoursePageProps) {
  const { id } = await params;
  const user = await requireAuthorizedInstructor(`/instructor/courses/${id}`);
  const course = await getInstructorCourseById(user.id, id);

  if (!course) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-caption text-ink-muted">
        <Link
          href="/instructor/courses"
          className="font-medium text-primary transition-colors hover:text-secondary"
        >
          &larr; My Courses
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink-subtle">{course.title}</span>
      </nav>

      <header className="flex flex-col gap-2 border-b border-border-subtle pb-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={course.isPublished ? "success" : "outline"}
            className={
              course.isPublished
                ? "font-mono"
                : "border-warning-border bg-warning-soft font-mono text-warning"
            }
          >
            {course.isPublished ? "Published" : "Draft"}
          </Badge>
          <span className="font-mono text-[0.6875rem] text-ink-subtle">
            /courses/{course.slug}
          </span>
        </div>
        <h1 className="font-display text-display-lg font-bold leading-tight text-ink-heading">
          {course.title}
        </h1>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="details-heading" className="flex flex-col gap-3">
            <h2
              id="details-heading"
              className="font-display text-display-md font-bold text-ink-heading"
            >
              Course Details
            </h2>
            <CourseForm
              mode="edit"
              courseId={course.id}
              initialValues={{
                title: course.title,
                shortDescription: course.shortDescription,
                description: course.description,
                category: course.category,
                difficulty: course.difficulty,
                estimatedDuration: course.estimatedDuration,
                thumbnail: course.thumbnail,
              }}
            />
          </section>

          <section
            id="curriculum"
            aria-labelledby="curriculum-heading"
            className="flex flex-col gap-3 scroll-mt-24"
          >
            <h2
              id="curriculum-heading"
              className="font-display text-display-md font-bold text-ink-heading"
            >
              Curriculum
            </h2>
            <CurriculumManager courseId={course.id} modules={course.modules} />
          </section>
        </div>

        <aside aria-label="Publishing controls" className="lg:sticky lg:top-24">
          <CoursePublishCard
            courseId={course.id}
            slug={course.slug}
            isPublished={course.isPublished}
            publishStatus={course.publishStatus}
          />
        </aside>
      </div>
    </div>
  );
}
