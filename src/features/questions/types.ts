export type QuestionStatus = "solved" | "unanswered";

export type QuestionFilter = "all" | "unanswered" | "solved";

export type QuestionSort = "newest" | "votes" | "answers";

export interface QuestionAuthor {
  name: string;
  username: string;
  image?: string;
}

export interface QuestionItem {
  id: string;
  title: string;
  preview: string;
  category: string;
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
