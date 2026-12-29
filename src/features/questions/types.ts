export type QuestionStatus = "OPEN" | "SOLVED";

export type QuestionFilter = "all" | "answered" | "unanswered" | "mine";

export type QuestionSort = "newest" | "votes" | "answers";

export type AnswerSort = "newest" | "oldest" | "votes";

export interface QuestionAuthor {
  username: string;
}

export interface QuestionCommunityRef {
  id: string;
  slug: string;
  name: string;
}

export interface AnswerItem {
  id: string;
  content: string;
  author: QuestionAuthor;
  isAccepted: boolean;
  votesCount: number;
  hasUpvoted: boolean;
  createdAtIso: string;
  postedAtLabel: string;
}

export interface QuestionItem {
  id: string;
  content: string;
  tags: readonly string[];
  author: QuestionAuthor;
  community: QuestionCommunityRef | null;
  status: QuestionStatus;
  viewCount: number;
  answersCount: number;
  votesCount: number;
  hasUpvoted: boolean;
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
