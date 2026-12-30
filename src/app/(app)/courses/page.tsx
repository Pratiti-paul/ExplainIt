import type { Metadata } from "next";
import { SectionHeading } from "@/components/common";
import { CoursesBrowser, SAMPLE_COURSES } from "@/features/courses";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Discover structured learning experiences, build new skills and learn at your own pace.",
};

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  await requireAuthenticatedUser("/courses");

  return (
    <div className="flex flex-col gap-7">
      <div className="border-b border-border-subtle pb-6">
        <SectionHeading
          as="h1"
          eyebrow="Structured Learning"
          title="Explore Courses"
          description="Discover structured learning experiences, build new skills and learn at your own pace."
        />
      </div>

      <CoursesBrowser courses={SAMPLE_COURSES} />
    </div>
  );
}
