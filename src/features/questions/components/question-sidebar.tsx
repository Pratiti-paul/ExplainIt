"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { TrendingTopic } from "../types";

export interface QuestionSidebarProps {
  topics: readonly TrendingTopic[];
  tags: readonly string[];
  activeQuery: string;
  onSelectQuery: (query: string) => void;
}

export function QuestionSidebar({
  topics,
  tags,
  activeQuery,
  onSelectQuery,
}: QuestionSidebarProps) {
  const normalizedActive = activeQuery.trim().toLowerCase();

  return (
    <aside
      aria-label="Topics and tags"
      className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start"
    >
      <Card variant="default" className="p-5 shadow-xs">
        <CardHeader className="border-b border-border-subtle pb-3">
          <CardTitle className="text-[1.125rem]">Trending Topics</CardTitle>
        </CardHeader>

        <ul className="mt-3 flex flex-col gap-1">
          {topics.map((topic) => {
            const isActive = normalizedActive === topic.query.toLowerCase();
            return (
              <li key={topic.label}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onSelectQuery(isActive ? "" : topic.query)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-sm px-3 py-2 text-start text-body-sm transition-colors duration-[var(--duration-fast)]",
                    isActive
                      ? "bg-blush/80 font-medium text-primary"
                      : "text-ink-muted hover:bg-surface-subtle hover:text-primary",
                  )}
                >
                  <span>{topic.label}</span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-pill",
                      isActive ? "bg-primary" : "bg-tertiary/60",
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card variant="default" className="p-5 shadow-xs">
        <CardHeader className="border-b border-border-subtle pb-3">
          <CardTitle className="text-[1.125rem]">Popular Tags</CardTitle>
        </CardHeader>

        <div className="mt-3 flex flex-wrap gap-2">
          {tags.map((tag) => {
            const isActive = normalizedActive === tag.toLowerCase();
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectQuery(isActive ? "" : tag)}
                className={cn(
                  "rounded-pill border px-3 py-1 font-mono text-caption transition-colors duration-[var(--duration-fast)]",
                  isActive
                    ? "border-primary bg-primary text-on-primary"
                    : "border-border bg-surface-subtle text-ink-muted hover:border-border-strong hover:bg-blush/50 hover:text-primary",
                )}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </Card>
    </aside>
  );
}
