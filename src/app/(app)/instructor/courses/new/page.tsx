import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { CourseForm } from "@/features/courses/components/instructor";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";

export const metadata: Metadata = {
  title: "Create Course",
};

export const dynamic = "force-dynamic";

export default async function NewInstructorCoursePage() {
  await requireAuthorizedInstructor("/instructor/courses/new");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <nav aria-label="Breadcrumb" className="text-caption text-ink-muted">
        <Link
          href="/instructor/courses"
          className="font-medium text-primary transition-colors hover:text-secondary"
        >
          &larr; Back to My Courses
        </Link>
      </nav>

      <div className="border-b border-border-subtle pb-5">
        <SectionHeading
          as="h1"
          eyebrow="Instructor Studio"
          title="Create a New Course"
          description="New courses are saved privately as drafts so you can build modules and lessons before publishing."
        />
      </div>

      <CourseForm mode="create" />
    </div>
  );
}
