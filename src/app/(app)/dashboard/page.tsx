import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRightIcon,
  Badge,
  buttonVariants,
  Card,
  NavGlyph,
} from "@/components/ui";
import type { IconName } from "@/config/navigation";
import {
  formatDashboardDate,
  formatShortDate,
  getGreetingForHour,
} from "@/features/dashboard/activity-utils";
import { LearningActivityCard } from "@/features/dashboard/components";
import { getDashboardData } from "@/features/dashboard/queries";
import type { DashboardActivityKind } from "@/features/dashboard/types";
import { isInstructorRole } from "@/lib/auth/instructor-policy";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { cn } from "@/lib/cn";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

interface StatCardConfig {
  id: string;
  label: string;
  value: number | null;
  caption: string;
  icon: IconName;
  href: string;
  accent: "burgundy" | "gold";
}

const ACTIVITY_META: Record<
  DashboardActivityKind,
  { icon: IconName; label: string; iconClass: string }
> = {
  question: {
    icon: "questions",
    label: "Question",
    iconClass: "bg-blush/65 text-primary border-border",
  },
  answer: {
    icon: "thinktank",
    label: "Answer",
    iconClass: "bg-warning-soft text-warning border-warning-border",
  },
  community: {
    icon: "communities",
    label: "Community",
    iconClass: "bg-surface-subtle text-secondary border-border",
  },
};

export default async function DashboardPage() {
  const user = await requireAuthenticatedUser("/dashboard");
  if (isInstructorRole(user.role)) {
    redirect("/instructor/dashboard");
  }
  const now = new Date();
  const data = await getDashboardData(user.id, now);
  const greeting = getGreetingForHour(now.getHours());
  const dateLabel = formatDashboardDate(now);

  const statCards: StatCardConfig[] = [
    {
      id: "courses-enrolled",
      label: "Courses enrolled",
      value: data.stats.coursesEnrolled,
      caption: data.hasLoadError ? "Temporarily unavailable" : "My Learning",
      icon: "courses",
      href: "/my-learning",
      accent: "gold",
    },
    {
      id: "questions-asked",
      label: "Questions asked",
      value: data.stats.questionsAsked,
      caption: data.hasLoadError ? "Temporarily unavailable" : "Ask & Answer",
      icon: "questions",
      href: "/questions",
      accent: "burgundy",
    },
    {
      id: "answers-contributed",
      label: "Answers contributed",
      value: data.stats.answersContributed,
      caption: data.hasLoadError ? "Temporarily unavailable" : "Shared solutions",
      icon: "thinktank",
      href: "/questions",
      accent: "gold",
    },
    {
      id: "communities-joined",
      label: "Communities joined",
      value: data.stats.communitiesJoined,
      caption: data.hasLoadError ? "Temporarily unavailable" : "Study circles",
      icon: "communities",
      href: "/communities",
      accent: "burgundy",
    },
  ];

  return (
    <div className="flex flex-col gap-6 sm:gap-7">
      {/* 1. Welcome Header */}
      <section
        aria-label="Welcome"
        className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-br from-surface-elevated via-surface to-warning-soft/80 p-6 shadow-card sm:p-8"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -end-12 -top-12 size-48 rounded-pill border border-warning-border/60 bg-warning-soft/40"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 end-20 size-36 rounded-pill bg-blush/35"
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-[0.6875rem] font-medium uppercase tracking-[0.07em] text-warning">
                {dateLabel}
              </span>
              <span
                aria-hidden="true"
                className="text-border-strong"
              >
                &middot;
              </span>
              <span className="font-mono text-[0.6875rem] text-secondary">
                @{user.username}
              </span>
            </div>

            <h1 className="mt-2 font-display text-display-lg font-bold leading-tight tracking-tight text-ink-heading">
              {greeting}, {user.name}
            </h1>
            <p className="mt-2 max-w-xl text-body-sm leading-relaxed text-ink-muted sm:text-body">
              Pick up a concept, share an explanation with your peers, or keep
              building momentum across your learning spaces.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/courses"
              className={buttonVariants({ variant: "primary", size: "sm" })}
            >
              <span>Explore Courses</span>
              <ArrowRightIcon className="size-3.5" />
            </Link>
            <Link
              href="/questions/ask"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "bg-surface-elevated",
              })}
            >
              Ask a Question
            </Link>
          </div>
        </div>
      </section>

      {/* 2. Learning Statistics */}
      <section aria-label="Learning statistics">
        <div className="grid grid-cols-1 gap-3.5 min-[380px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Link
              key={stat.id}
              href={stat.href}
              className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <Card className="flex h-full flex-col justify-between p-4 transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:border-border-strong group-hover:shadow-card-hover sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-caption font-medium text-ink-muted">
                    {stat.label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "inline-flex size-9 shrink-0 items-center justify-center rounded-lg border",
                      stat.accent === "gold"
                        ? "border-warning-border bg-warning-soft text-warning"
                        : "border-border bg-blush/55 text-primary",
                    )}
                  >
                    <NavGlyph name={stat.icon} className="size-4" />
                  </span>
                </div>

                <div className="mt-4">
                  <p className="font-display text-display-md font-bold leading-none tabular-nums text-ink-heading">
                    {stat.value !== null ? stat.value : "—"}
                  </p>
                  <p className="mt-1.5 font-mono text-[0.6875rem] text-ink-subtle">
                    {stat.caption}
                  </p>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Analytics & Learning Grid */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          {/* 3. Learning Activity */}
          <LearningActivityCard
            activity={data.activity}
            hasLoadError={data.hasLoadError}
          />

          {/* 4. Continue Learning */}
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-display-sm font-bold text-ink-heading">
                  Continue Learning
                </h2>
                <Badge
                  variant="outline"
                  className="border-warning-border bg-warning-soft font-mono text-warning"
                >
                  Courses
                </Badge>
              </div>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-caption font-medium text-primary transition-colors hover:text-secondary"
              >
                <span>Browse all</span>
                <ArrowRightIcon className="size-3.5" />
              </Link>
            </div>

            <div className="mt-4 flex flex-col gap-4 rounded-xl border border-dashed border-warning-border bg-gradient-to-br from-surface via-surface to-warning-soft/65 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <span
                  aria-hidden="true"
                  className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-warning-border bg-surface-elevated text-warning shadow-xs"
                >
                  <NavGlyph name="courses" className="size-5" />
                </span>
                <div>
                  <h3 className="font-display text-[1.125rem] font-bold text-ink-heading">
                    No enrolled courses yet
                  </h3>
                  <p className="mt-1 max-w-md text-body-sm leading-relaxed text-ink-muted">
                    Explore structured syllabi across programming, AI, data
                    science, and mathematics. Enrolment and lesson progress
                    tracking will appear here soon.
                  </p>
                </div>
              </div>

              <Link
                href="/courses"
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "shrink-0 self-start sm:self-center",
                })}
              >
                Explore Courses
              </Link>
            </div>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          {/* 5. Achievements */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Achievements
              </h2>
              <span className="font-mono text-[0.6875rem] text-ink-subtle">
                Badges &amp; certificates
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-warning-border bg-warning-soft/45 px-5 py-8 text-center">
              <span
                aria-hidden="true"
                className="mb-3 inline-flex size-11 items-center justify-center rounded-pill border border-warning-border bg-surface-elevated text-warning"
              >
                <NavGlyph name="recognition" className="size-5" />
              </span>
              <p className="font-display text-[1.0625rem] font-bold text-ink-heading">
                No achievements earned yet
              </p>
              <p className="mt-1 max-w-xs text-caption leading-relaxed text-ink-muted">
                Verified badges and course certificates will appear here once
                achievement tracking is enabled.
              </p>
            </div>
          </Card>

          {/* 6. Recent Activity */}
          <Card className="p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Recent Activity
              </h2>
              {data.recentActivity.length > 0 ? (
                <Badge variant="default" className="font-mono">
                  {data.recentActivity.length}
                </Badge>
              ) : null}
            </div>

            {data.hasLoadError ? (
              <div className="mt-4 rounded-xl border border-dashed border-border bg-surface px-4 py-8 text-center">
                <p className="text-body-sm font-medium text-ink-heading">
                  Recent activity unavailable
                </p>
                <p className="mt-1 text-caption text-ink-muted">
                  Please refresh shortly to retry loading your latest updates.
                </p>
              </div>
            ) : data.recentActivity.length === 0 ? (
              <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-5 py-8 text-center">
                <p className="font-display text-[1.0625rem] font-bold text-ink-heading">
                  Nothing here just yet
                </p>
                <p className="mt-1 max-w-xs text-caption leading-relaxed text-ink-muted">
                  Ask a question, contribute an answer, or join a study
                  community to build your recent timeline.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Link
                    href="/questions"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Ask &amp; Answer
                  </Link>
                  <Link
                    href="/communities"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Communities
                  </Link>
                </div>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-border-subtle">
                {data.recentActivity.map((item) => {
                  const meta = ACTIVITY_META[item.kind];
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        className="group flex items-start gap-3 rounded-lg px-2 py-3 transition-colors duration-[var(--duration-fast)] hover:bg-warning-soft/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md border",
                            meta.iconClass,
                          )}
                        >
                          <NavGlyph name={meta.icon} className="size-3.5" />
                        </span>

                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 text-body-sm font-medium text-ink-heading group-hover:text-secondary">
                            {item.title}
                          </p>
                          <p className="mt-0.5 line-clamp-1 text-caption text-ink-muted">
                            {item.subtitle}
                          </p>
                        </div>

                        <span className="mt-0.5 shrink-0 font-mono text-[0.6875rem] text-ink-subtle">
                          {formatShortDate(item.createdAt)}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
