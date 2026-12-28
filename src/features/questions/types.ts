export type QuestionStatus = "OPEN" | "SOLVED";

export type QuestionFilter = "all" | "unanswered" | "solved";

export type QuestionSort = "newest" | "answers";

export type AnswerSort = "newest" | "oldest";

export interface QuestionAuthor {
  username: string;
}

export interface AnswerItem {
  id: string;
  content: string;
  author: QuestionAuthor;
  isAccepted: boolean;
  createdAtIso: string;
  postedAtLabel: string;
}

export interface QuestionItem {
  id: string;
  content: string;
  tags: readonly string[];
  author: QuestionAuthor;
  status: QuestionStatus;
  viewCount: number;
  answersCount: number;
  createdAtIso: string;
  postedAtLabel: string;
}

export interface DiscoveryTopic {
  label: string;
  query: string;
}

export interface QuestionFeedSuccess {
  status: "ok";
  questions: QuestionItem[];
  totalCount: number;
  hasMore: boolean;
  page: number;
  pageSize: number;
}

export interface QuestionFeedError {
  status: "error";
  message: string;
}

export type QuestionFeedResult = QuestionFeedSuccess | QuestionFeedError;
