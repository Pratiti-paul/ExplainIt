import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants, Card, InfoIcon } from "@/components/ui";
import { DEMO_LEARNING_NOTICE_COPY } from "@/features/courses/demo-learning-copy";
import { getPublishedCourseBySlug } from "@/features/courses/queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Course Demo Notice",
};

export const dynamic = "force-dynamic";

interface LessonReaderPageProps {
  params: Promise<{ slug: string; lessonId: string }>;
}

/**
 * Prevents bypassing the demo learning notice via direct lesson URLs.
 * Does NOT start a learning session or mutate enrollment/progress records.
 */
export default async function LessonReaderPage({
  params,
}: LessonReaderPageProps) {
  const { slug, lessonId } = await params;
  await requireAuthenticatedUser(`/courses/${slug}/learn/${lessonId}`);

  const course = await getPublishedCourseBySlug(slug);
  if (!course) {
    notFound();
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-14 text-center">
      <Card className="flex w-full flex-col items-center gap-4 p-8 sm:p-10">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
        >
          <InfoIcon className="size-6" />
        </span>

        <div className="flex flex-col gap-2">
          <h1 className="font-display text-display-md font-bold text-primary">
            {DEMO_LEARNING_NOTICE_COPY.title}
          </h1>
          <p className="max-w-md text-body-sm leading-relaxed text-ink-muted">
            {DEMO_LEARNING_NOTICE_COPY.description}
          </p>
        </div>

        <Link
          href={`/courses/${course.slug}`}
          className={buttonVariants({
            variant: "primary",
            size: "md",
            className: "mt-2",
          })}
        >
          Back to Course Overview
        </Link>
      </Card>
    </div>
  );
}
