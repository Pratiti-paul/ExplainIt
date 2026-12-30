import Link from "next/link";
import { buttonVariants, Card, NavGlyph } from "@/components/ui";

export default function CourseNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-14 text-center">
      <Card className="flex w-full flex-col items-center p-8 sm:p-10">
        <span
          aria-hidden="true"
          className="mb-4 inline-flex size-12 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
        >
          <NavGlyph name="courses" className="size-5" />
        </span>
        <h1 className="font-display text-display-md font-bold text-ink-heading">
          Course not found
        </h1>
        <p className="mt-2 max-w-md text-body-sm leading-relaxed text-ink-muted">
          This course may not exist or is not currently published. Explore our
          published catalog to discover available learning paths.
        </p>
        <Link
          href="/courses"
          className={buttonVariants({
            variant: "primary",
            size: "sm",
            className: "mt-6",
          })}
        >
          Back to Courses
        </Link>
      </Card>
    </div>
  );
}
