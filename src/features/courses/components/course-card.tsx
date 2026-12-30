import Link from "next/link";
import {
  ArrowRightIcon,
  Badge,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import type { CourseSummary } from "../types";
import { CourseCover } from "./course-cover";

export interface CourseCardProps {
  course: CourseSummary;
}

export function CourseCard({ course }: CourseCardProps) {
  return (
    <Card className="group flex h-full flex-col overflow-hidden transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] hover:border-border-strong hover:shadow-card-hover">
      <Link
        href={`/courses/${course.slug}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
      >
        <CourseCover
          tone={course.coverTone}
          code={course.coverCode}
          title={course.title}
          thumbnail={course.thumbnail}
        />
      </Link>

      <CardHeader className="flex-1 px-5 pb-2 pt-4">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          <Badge variant="blush">{course.category}</Badge>
          <Badge variant="default" className="font-mono">
            {course.difficulty}
          </Badge>
        </div>

        <CardTitle className="text-[1.25rem] leading-snug">
          <Link
            href={`/courses/${course.slug}`}
            className="transition-colors hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            {course.title}
          </Link>
        </CardTitle>

        <p className="mt-1.5 line-clamp-3 text-body-sm leading-relaxed text-ink-muted">
          {course.shortDescription}
        </p>
      </CardHeader>

      <CardContent className="px-5 py-2">
        <p className="text-caption font-medium text-ink-heading">
          {course.instructor.name}
          <span className="ms-1.5 font-mono text-[0.6875rem] font-normal text-ink-subtle">
            @{course.instructor.username}
          </span>
        </p>
        <p className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">
          {course.lessonCount}{" "}
          {course.lessonCount === 1 ? "lesson" : "lessons"} &middot;{" "}
          {course.estimatedDuration}
        </p>
      </CardContent>

      <CardFooter className="mt-auto border-t border-border-subtle px-5 py-3">
        <Link
          href={`/courses/${course.slug}`}
          className="inline-flex w-full items-center justify-between gap-2 text-body-sm font-medium text-primary transition-colors group-hover:text-secondary"
        >
          <span>View Course</span>
          <ArrowRightIcon className="size-4 transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5" />
        </Link>
      </CardFooter>
    </Card>
  );
}
