"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import {
  AlertCircleIcon,
  Button,
  buttonVariants,
  CloseIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { buildQuestionsUrl } from "../feed-query";
import type {
  DiscoveryTopic,
  QuestionFilter,
  QuestionItem,
  QuestionSort,
} from "../types";
import { QuestionCard } from "./question-card";
import { QuestionSidebar } from "./question-sidebar";

const FILTER_OPTIONS: readonly { value: QuestionFilter; label: string }[] = [
  { value: "all", label: "All Questions" },
  { value: "answered", label: "Answered" },
  { value: "unanswered", label: "Unanswered" },
  { value: "mine", label: "My Questions" },
] as const;

export interface QuestionFeedProps {
  questions: readonly QuestionItem[];
  totalCount: number;
  hasMore: boolean;
  page: number;
  query: string;
  filter: QuestionFilter;
  sort: QuestionSort;
  loadError?: string;
  trendingTopics: readonly DiscoveryTopic[];
  popularTags: readonly string[];
}

export function QuestionFeed({
  questions,
  totalCount,
  hasMore,
  page,
  query,
  filter,
  sort,
  loadError,
  trendingTopics,
  popularTags,
}: QuestionFeedProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(query);
  const [prevQuery, setPrevQuery] = useState(query);

  if (prevQuery !== query) {
    setPrevQuery(query);
    setSearchInput(query);
  }

  function navigateWith(next: {
    query?: string;
    filter?: QuestionFilter;
    sort?: QuestionSort;
    page?: number;
  }) {
    const url = buildQuestionsUrl({
      query: next.query ?? query,
      filter: next.filter ?? filter,
      sort: next.sort ?? sort,
      page: next.page ?? 1,
    });
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWith({ query: searchInput, page: 1 });
  }

  function handleClearSearch() {
    setSearchInput("");
    navigateWith({ query: "", page: 1 });
  }

  function toggleTagQuery(tag: string) {
    const isActive = query.trim().toLowerCase() === tag.toLowerCase();
    const nextQuery = isActive ? "" : tag;
    setSearchInput(nextQuery);
    navigateWith({ query: nextQuery, page: 1 });
  }

  function clearAll() {
    setSearchInput("");
    navigateWith({ query: "", filter: "all", sort: "newest", page: 1 });
  }

  const hasActiveControls = query.trim().length > 0 || filter !== "all";

  return (
    <div className="flex flex-col gap-6">
      {/* Wide search bar */}
      <form onSubmit={handleSearchSubmit} role="search" className="relative flex w-full items-center">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-s-4 flex items-center text-ink-subtle"
        >
          <SearchIcon className="size-4" />
        </span>
        <input
          type="search"
          name="q"
          aria-label="Search questions"
          placeholder="Search questions..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="min-h-12 w-full rounded-lg border border-border bg-surface-elevated py-2.5 ps-11 pe-11 text-body text-ink placeholder:text-ink-subtle/80 shadow-xs transition-colors duration-[var(--duration-fast)] hover:border-border-strong focus-visible:border-ring"
        />
        {searchInput.length > 0 ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={handleClearSearch}
            className="absolute end-2.5 inline-flex size-8 items-center justify-center rounded-sm text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-primary"
          >
            <CloseIcon className="size-4" />
          </button>
        ) : null}
      </form>

      {/* Filters & sort toolbar */}
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Filter questions"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_OPTIONS.map((option) => {
            const isSelected = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => navigateWith({ filter: option.value, page: 1 })}
                className={cn(
                  "min-h-9 cursor-pointer rounded-pill border px-4 py-1.5 text-body-sm font-medium transition-colors duration-[var(--duration-fast)]",
                  isSelected
                    ? "border-primary bg-primary text-on-primary shadow-xs"
                    : "border-border bg-surface-elevated text-ink-muted hover:border-border-strong hover:bg-blush/55 hover:text-primary",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <label
            htmlFor="question-sort-select"
            className="whitespace-nowrap font-mono text-caption text-ink-subtle"
          >
            Sort by
          </label>
          <select
            id="question-sort-select"
            value={sort}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "newest" || value === "votes" || value === "answers") {
                navigateWith({ sort: value, page: 1 });
              }
            }}
            className="min-h-9 rounded-sm border border-border bg-surface-elevated px-3 py-1.5 text-body-sm text-ink transition-colors hover:border-border-strong focus-visible:border-ring"
          >
            <option value="newest">Newest</option>
            <option value="votes">Most Votes</option>
            <option value="answers">Most Answers</option>
          </select>
        </div>
      </div>

      {/* Two-column layout: Feed left, Topics & Tags right */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
        <section
          aria-label="Recent Questions"
          aria-busy={isPending}
          className={cn(
            "flex min-w-0 flex-col gap-4 transition-opacity duration-[var(--duration-fast)]",
            isPending ? "opacity-70" : undefined,
          )}
        >
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-display-md font-bold text-ink-heading">
              Recent Questions
            </h2>
            {!loadError ? (
              <p
                aria-live="polite"
                className="whitespace-nowrap font-mono text-caption text-ink-subtle"
              >
                {totalCount} {totalCount === 1 ? "question" : "questions"}
              </p>
            ) : null}
          </div>

          {loadError ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-card border border-error-border bg-error-soft px-5 py-4 text-body-sm text-error"
            >
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
              <p className="leading-snug">{loadError}</p>
            </div>
          ) : questions.length > 0 ? (
            <>
              <div className="flex flex-col gap-4">
                {questions.map((question) => (
                  <QuestionCard
                    key={question.id}
                    question={question}
                    activeQuery={query}
                    onSelectTag={toggleTagQuery}
                  />
                ))}
              </div>

              {hasMore ? (
                <div className="mt-2 flex flex-col items-center gap-2">
                  <p className="font-mono text-caption text-ink-subtle">
                    Showing {questions.length} of {totalCount} questions
                  </p>
                  <Button
                    variant="outline"
                    size="md"
                    disabled={isPending}
                    onClick={() => navigateWith({ page: page + 1 })}
                  >
                    {isPending ? "Loading..." : "Load more questions"}
                  </Button>
                </div>
              ) : null}
            </>
          ) : hasActiveControls ? (
            <div className="flex flex-col items-center justify-center rounded-card border border-border bg-surface-subtle/60 px-6 py-12 text-center">
              <p className="font-display text-display-sm font-bold text-ink-heading">
                No matching questions found
              </p>
              <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
                Try broadening your search keywords or switching back to all
                questions.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={clearAll}
                className="mt-4"
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center rounded-card border border-border bg-surface-subtle/60 px-6 py-12 text-center">
              <p className="font-display text-display-sm font-bold text-ink-heading">
                No questions yet
              </p>
              <p className="mt-1.5 max-w-md text-body-sm text-ink-muted">
                Be the first to start a discussion by asking a question.
              </p>
              <Link
                href="/questions/ask"
                className={buttonVariants({
                  variant: "primary",
                  size: "sm",
                  className: "mt-4",
                })}
              >
                <PlusIcon className="size-4" />
                Ask a Question
              </Link>
            </div>
          )}
        </section>

        <QuestionSidebar
          topics={trendingTopics}
          tags={popularTags}
          activeQuery={query}
          onSelectQuery={toggleTagQuery}
        />
      </div>
    </div>
  );
}
