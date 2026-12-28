export type QuestionStatus = "solved" | "unanswered";

export type QuestionFilter = "all" | "unanswered" | "solved";

export type QuestionSort = "newest" | "votes" | "answers";

export interface QuestionAuthor {
  username: string;
}

export interface QuestionItem {
  id: string;
  content: string;
  tags: readonly string[];
  author: QuestionAuthor;
  postedAtLabel: string;
  postedAtTimestamp: number;
  upvotes: number;
  answersCount: number;
  status: QuestionStatus;
}

export interface TrendingTopic {
  label: string;
  query: string;
}
