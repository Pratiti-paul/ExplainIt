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
          const next = event.target.value === "oldest" ? "oldest" : "newest";
          const url =
            next === "oldest"
              ? `/questions/${questionId}?answers=oldest`
              : `/questions/${questionId}`;
          startTransition(() => {
            router.replace(url, { scroll: false });
          });
        }}
        className="min-h-8 rounded-sm border border-border bg-surface-elevated px-2.5 py-1 text-caption text-ink transition-colors hover:border-border-strong focus-visible:border-ring disabled:opacity-60"
      >
        <option value="newest">Newest first</option>
        <option value="oldest">Oldest first</option>
      </select>
    </div>
  );
}
