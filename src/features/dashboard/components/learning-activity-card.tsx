"use client";

import { useState } from "react";
import { Badge, Card, NavGlyph } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { DashboardActivitySeries } from "../types";

type Timeframe = "weekly" | "monthly";

export interface LearningActivityCardProps {
  activity: DashboardActivitySeries;
  hasLoadError?: boolean;
}

export function LearningActivityCard({
  activity,
  hasLoadError = false,
}: LearningActivityCardProps) {
  const [timeframe, setTimeframe] = useState<Timeframe>("weekly");

  const buckets = timeframe === "weekly" ? activity.weekly : activity.monthly;
  const totalCount =
    timeframe === "weekly" ? activity.weeklyTotal : activity.monthlyTotal;
  const hasAnyActivity = activity.monthlyTotal > 0;
  const maxTotal = Math.max(1, ...buckets.map((bucket) => bucket.total));

  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Learning Activity
            </h2>
            {totalCount > 0 ? (
              <Badge
                variant="outline"
                className="border-warning-border bg-warning-soft font-mono text-warning"
              >
                {totalCount}{" "}
                {totalCount === 1 ? "contribution" : "contributions"}
              </Badge>
            ) : null}
          </div>
          <p className="mt-1 text-caption text-ink-muted">
            {timeframe === "weekly"
              ? "Questions, answers, and communities joined over the past 7 days."
              : "Questions, answers, and communities joined over the past 4 weeks."}
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Activity timeframe"
          className="inline-flex self-start rounded-pill border border-border bg-surface p-0.5"
        >
          {(["weekly", "monthly"] as const).map((option) => {
            const active = timeframe === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTimeframe(option)}
                className={cn(
                  "cursor-pointer rounded-pill px-3 py-1 text-caption font-medium capitalize transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  active
                    ? "bg-primary text-on-primary shadow-xs"
                    : "text-ink-muted hover:text-primary",
                )}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {hasLoadError ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-5 py-10 text-center">
          <p className="text-body-sm font-medium text-ink-heading">
            Activity couldn&apos;t be loaded right now
          </p>
          <p className="mt-1 max-w-sm text-caption text-ink-muted">
            Please refresh the page in a moment to try loading your learning
            activity again.
          </p>
        </div>
      ) : !hasAnyActivity ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-warning-border bg-warning-soft/55 px-5 py-10 text-center">
          <span
            aria-hidden="true"
            className="mb-3 inline-flex size-11 items-center justify-center rounded-pill border border-warning-border bg-surface-elevated text-warning"
          >
            <NavGlyph name="thinktank" className="size-5" />
          </span>
          <p className="font-display text-[1.125rem] font-bold text-ink-heading">
            No learning activity yet
          </p>
          <p className="mt-1 max-w-sm text-caption leading-relaxed text-ink-muted">
            Your learning activity will appear here as you ask questions, share
            answers, and join communities.
          </p>
        </div>
      ) : totalCount === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface px-5 py-10 text-center">
          <p className="font-display text-[1.0625rem] font-bold text-ink-heading">
            Quiet week so far
          </p>
          <p className="mt-1 max-w-sm text-caption leading-relaxed text-ink-muted">
            No recorded contributions in the last 7 days. Switch to{" "}
            <span className="font-medium text-primary">Monthly</span> to see
            your recent activity.
          </p>
        </div>
      ) : (
        <div className="mt-6 min-w-0 overflow-x-auto">
          <div
            role="img"
            aria-label={`${timeframe} learning activity chart showing ${totalCount} total contributions`}
            className="flex h-44 min-w-[16rem] items-end gap-1.5 rounded-xl border border-border-subtle bg-gradient-to-b from-surface to-warning-soft/35 px-2.5 pb-3 pt-5 sm:gap-4 sm:px-5"
          >
            {buckets.map((bucket) => {
              const heightPct =
                bucket.total > 0
                  ? Math.max(12, Math.round((bucket.total / maxTotal) * 100))
                  : 4;
              const isPeak = bucket.total > 0 && bucket.total === maxTotal;

              return (
                <div
                  key={bucket.id}
                  className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                  title={`${bucket.fullLabel}: ${bucket.total} (${bucket.questions} Q, ${bucket.answers} A, ${bucket.communities} C)`}
                >
                  <span
                    className={cn(
                      "font-mono text-[0.625rem] tabular-nums transition-opacity sm:text-[0.6875rem]",
                      bucket.total > 0
                        ? "font-medium text-ink-heading"
                        : "text-ink-subtle/60",
                    )}
                  >
                    {bucket.total}
                  </span>

                  <div className="flex h-28 w-full max-w-12 items-end justify-center">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className={cn(
                        "w-full rounded-t-md transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)]",
                        bucket.total === 0
                          ? "bg-border-subtle"
                          : isPeak
                            ? "bg-gradient-to-t from-primary to-secondary shadow-xs"
                            : "bg-primary/70 group-hover:bg-primary",
                      )}
                    />
                  </div>

                  <span className="truncate font-mono text-[0.625rem] text-ink-muted sm:text-[0.6875rem]">
                    {bucket.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-[0.6875rem] text-ink-subtle">
            <span className="font-mono">
              Includes questions asked, answers posted &amp; communities joined
            </span>
            <span className="font-mono">Course study time coming soon</span>
          </div>
        </div>
      )}
    </Card>
  );
}
