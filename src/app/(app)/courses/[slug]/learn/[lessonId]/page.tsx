import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LessonReader } from "@/features/courses/components";
import { getLessonReaderData } from "@/features/courses/enrollment-service";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Lesson Reader",
};

export const dynamic = "force-dynamic";

interface LessonReaderPageProps {
  params: Promise<{ slug: string; lessonId: string }>;
}

export default async function LessonReaderPage({
  params,
}: LessonReaderPageProps) {
  const { slug, lessonId } = await params;
  const user = await requireAuthenticatedUser(
    `/courses/${slug}/learn/${lessonId}`,
  );

  const result = await getLessonReaderData(user.id, slug, lessonId);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "not_enrolled") {
    redirect(`/courses/${result.courseSlug}`);
  }

  return (
    <LessonReader
      course={result.course}
      lesson={result.lesson}
      modules={result.modules}
      initialProgress={result.progress}
      previousLesson={result.previousLesson}
      nextLesson={result.nextLesson}
    />
  );
}
