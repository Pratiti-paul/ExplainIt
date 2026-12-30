import { Badge, ChevronDownIcon } from "@/components/ui";
import type { CourseLessonType, CourseModule } from "../types";

const LESSON_TYPE_LABEL: Record<CourseLessonType, string> = {
  reading: "Reading",
  exercise: "Exercise",
  project: "Project",
  quiz: "Quiz",
};

export interface CourseCurriculumProps {
  modules: readonly CourseModule[];
}

export function CourseCurriculum({ modules }: CourseCurriculumProps) {
  return (
    <div className="flex flex-col gap-3">
      {modules.map((mod, moduleIndex) => (
        <details
          key={mod.id}
          open={moduleIndex === 0}
          className="group overflow-hidden rounded-xl border border-border bg-surface-elevated"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-blush/20 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-[1.125rem] font-bold leading-snug text-ink-heading">
                  {mod.title}
                </h3>
                <Badge variant="default" className="font-mono">
                  {mod.lessons.length}{" "}
                  {mod.lessons.length === 1 ? "lesson" : "lessons"}
                </Badge>
              </div>
              <p className="mt-1 text-caption text-ink-muted">{mod.summary}</p>
            </div>
            <ChevronDownIcon className="size-4 shrink-0 text-ink-muted transition-transform duration-[var(--duration-fast)] group-open:rotate-180" />
          </summary>

          <ul className="divide-y divide-border-subtle border-t border-border-subtle bg-surface/50">
            {mod.lessons.map((lesson, lessonIndex) => (
              <li
                key={lesson.id}
                className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                    {String(lessonIndex + 1).padStart(2, "0")}
                  </span>
                  <span className="text-body-sm text-ink">{lesson.title}</span>
                </div>

                <div className="flex shrink-0 items-center gap-2.5 ps-7 sm:ps-0">
                  <Badge variant="blush" className="font-mono text-[0.6875rem]">
                    {LESSON_TYPE_LABEL[lesson.type]}
                  </Badge>
                  <span className="w-12 text-end font-mono text-[0.6875rem] text-ink-subtle">
                    {lesson.durationMinutes} min
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
