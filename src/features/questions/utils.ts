import type {
  QuestionFilter,
  QuestionItem,
  QuestionSort,
} from "./types";

export interface QuestionQueryOptions {
  query: string;
  filter: QuestionFilter;
  sort: QuestionSort;
}

export function filterAndSortQuestions(
  questions: readonly QuestionItem[],
  { query, filter, sort }: QuestionQueryOptions,
): QuestionItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = questions.filter((question) => {
    if (filter === "solved" && question.status !== "solved") return false;
    if (filter === "unanswered" && question.status !== "unanswered") {
      return false;
    }

    if (!normalizedQuery) return true;

    const searchableText = [
      question.title,
      question.preview,
      question.category,
      ...question.tags,
    ]
      .join(" ")
      .toLowerCase();

    return searchableText.includes(normalizedQuery);
  });

  return [...filtered].sort((a, b) => {
    switch (sort) {
      case "votes":
        return b.upvotes - a.upvotes || b.postedAtTimestamp - a.postedAtTimestamp;
      case "answers":
        return (
          b.answersCount - a.answersCount ||
          b.postedAtTimestamp - a.postedAtTimestamp
        );
      case "newest":
      default:
        return b.postedAtTimestamp - a.postedAtTimestamp;
    }
  });
}
