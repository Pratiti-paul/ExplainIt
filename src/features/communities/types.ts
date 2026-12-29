export type CommunityCategory =
  | "Computer Science"
  | "Artificial Intelligence"
  | "Mathematics"
  | "Data Science"
  | "Web Development"
  | "Other";

export type CommunityCategoryFilter = "All" | CommunityCategory;

export type CommunityScope = "all" | "mine";

export type CommunityMemberRole = "OWNER" | "MEMBER";

export type CommunityAccentVariant =
  | "burgundy"
  | "wine"
  | "rose"
  | "blush"
  | "slate-rose"
  | "deep-plum";

export type CommunityDetailTab = "discussions" | "about" | "members";

export type CommunityManageTab =
  | "settings"
  | "guidelines"
  | "members"
  | "moderation";

export interface CommunityMemberItem {
  id: string;
  username: string;
  role: CommunityMemberRole;
  joinedAtIso: string;
  joinedAtLabel: string;
}

export interface CommunityModerationQuestionItem {
  id: string;
  content: string;
  authorUsername: string;
  tags: string[];
  answersCount: number;
  votesCount: number;
  isSolved: boolean;
  createdAtIso: string;
  createdAtLabel: string;
  removedAtIso: string | null;
  removedAtLabel: string | null;
}

export interface CommunityOptionItem {
  id: string;
  slug: string;
  name: string;
  category: CommunityCategory;
}

export interface CommunitySummaryItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: CommunityCategory;
  tags: string[];
  memberCount: number;
  viewerRole: CommunityMemberRole | null;
  isMember: boolean;
  createdByUsername: string;
  createdAtIso: string;
  createdAtLabel: string;
  accent: CommunityAccentVariant;
  monogram: string;
}

export interface CommunityChipItem {
  id: string;
  slug: string;
  name: string;
  monogram: string;
  role: CommunityMemberRole;
}

export interface CommunityDetailItem extends CommunitySummaryItem {
  guidelines: string[];
  members: CommunityMemberItem[];
  ownerCount: number;
  questionsCount: number;
}

export interface CommunityManageData extends CommunityDetailItem {
  removedQuestionsCount: number;
  activeQuestions: CommunityModerationQuestionItem[];
  removedQuestions: CommunityModerationQuestionItem[];
}

export type CommunitiesListResult =
  | {
      status: "ok";
      communities: CommunitySummaryItem[];
      myCommunities: CommunityChipItem[];
      totalCount: number;
      hasMore: boolean;
      page: number;
      pageSize: number;
    }
  | {
      status: "error";
      message: string;
    };

export interface CreateCommunityFormValues {
  name: string;
  description: string;
  category: CommunityCategory;
  tags: string[];
}

export interface CreateCommunityErrors {
  name?: string;
  description?: string;
  category?: string;
  tags?: string;
}

export const COMMUNITY_CATEGORIES = [
  "Computer Science",
  "Artificial Intelligence",
  "Mathematics",
  "Data Science",
  "Web Development",
  "Other",
] as const;

export const COMMUNITY_CATEGORY_FILTERS: readonly CommunityCategoryFilter[] = [
  "All",
  ...COMMUNITY_CATEGORIES,
] as const;

export const COMMUNITY_MAX_TAGS = 5;
