import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SectionHeading } from "@/components/common";
import { buttonVariants } from "@/components/ui";
import { CoursesBrowser } from "@/features/courses/components";
import { parseCourseQueryParams } from "@/features/courses/course-query";
import { getPublishedCourses } from "@/features/courses/queries";
import type { CourseQueryParams } from "@/features/courses/types";
import { isAuthorizedInstructor } from "@/lib/auth/instructor";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Courses",
  description:
    "Discover structured learning experiences, build new skills and learn at your own pace.",
};

export const dynamic = "force-dynamic";

interface CoursesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function CoursesCatalogSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading courses" className="flex flex-col gap-7">
      <div className="flex flex-col gap-3">
        <div className="h-11 w-full animate-pulse rounded-pill bg-surface-subtle" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-8 w-24 animate-pulse rounded-pill bg-surface-subtle"
            />
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="overflow-hidden rounded-card border border-border bg-surface-elevated"
          >
            <div className="aspect-[16/9] animate-pulse bg-blush/35" />
            <div className="flex flex-col gap-2.5 p-5">
              <div className="h-4 w-24 animate-pulse rounded-pill bg-blush/45" />
              <div className="h-5 w-3/4 animate-pulse rounded-sm bg-surface-subtle" />
              <div className="h-3.5 w-full animate-pulse rounded-sm bg-surface-subtle" />
              <div className="h-3.5 w-2/3 animate-pulse rounded-sm bg-surface-subtle" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function CoursesCatalogSection({ params }: { params: CourseQueryParams }) {
  const catalog = await getPublishedCourses(params);
  return <CoursesBrowser catalog={catalog} params={params} />;
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const user = await requireAuthenticatedUser("/courses");
  const canManageCourses = isAuthorizedInstructor(user);

  const resolvedParams = await searchParams;
  const params = parseCourseQueryParams(resolvedParams);

  return (
    <div className="flex flex-col gap-7">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="Structured Learning"
          title="Explore Courses"
          description="Discover structured learning experiences, build new skills and learn at your own pace."
        />
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <Link
            href="/my-learning"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "shrink-0",
            })}
          >
            My Learning
          </Link>
          {canManageCourses ? (
            <Link
              href="/instructor/courses"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "shrink-0",
              })}
            >
              Manage Courses
            </Link>
          ) : null}
        </div>
      </div>

      <Suspense
        key={JSON.stringify(params)}
        fallback={<CoursesCatalogSkeleton />}
      >
        <CoursesCatalogSection params={params} />
      </Suspense>
    </div>
  );
}
