"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { AnswerSort } from "../types";

export interface AnswerSortSelectProps {
  questionId: string;
  sort: AnswerSort;
}

export function AnswerSortSelect({ questionId, sort }: AnswerSortSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex items-center gap-2">
      <label
        htmlFor="answer-sort-select"
        className="whitespace-nowrap font-mono text-caption text-ink-subtle"
      >
        Sort answers
      </label>
      <select
        id="answer-sort-select"
        value={sort}
        disabled={isPending}
        onChange={(event) => {
          const value = event.target.value;
          const next =
            value === "oldest" || value === "votes" ? value : "newest";
          const url =
            next === "newest"
              ? `/questions/${questionId}`
              : `/questions/${questionId}?answers=${next}`;
          startTransition(() => {
            router.replace(url, { scroll: false });
          });
        }}
        className="min-h-8 rounded-sm border border-border bg-surface-elevated px-2.5 py-1 text-caption text-ink transition-colors hover:border-border-strong focus-visible:border-ring disabled:opacity-60"
      >
        <option value="newest">Newest</option>
        <option value="oldest">Oldest</option>
        <option value="votes">Most Votes</option>
      </select>
    </div>
  );
}
