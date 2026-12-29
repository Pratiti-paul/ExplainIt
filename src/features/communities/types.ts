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

/** Temporary sample discussion preview shown only when available in Phase 5B. */
export interface CommunitySampleDiscussion {
  id: string;
  content: string;
  authorUsername: string;
  postedAtLabel: string;
  tags: readonly string[];
  votesCount: number;
  answersCount: number;
  isSolved?: boolean;
}

export interface CommunityMemberItem {
  id: string;
  username: string;
  role: CommunityMemberRole;
  joinedAtIso: string;
  joinedAtLabel: string;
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
  members: CommunityMemberItem[];
  ownerCount: number;
  sampleDiscussions: readonly CommunitySampleDiscussion[];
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
