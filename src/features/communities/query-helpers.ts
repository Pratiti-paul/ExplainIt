import type { Prisma } from "@prisma/client";
import {
  COMMUNITY_CATEGORIES,
  type CommunityAccentVariant,
  type CommunityCategory,
  type CommunityCategoryFilter,
  type CommunityMemberRole,
  type CommunityScope,
  type CommunitySummaryItem,
} from "./types.ts";
import { getCommunityMonogram } from "./validation.ts";

export const COMMUNITIES_PAGE_SIZE = 12;
export const COMMUNITIES_MAX_LOADED = 120;

const ACCENT_PALETTE: readonly CommunityAccentVariant[] = [
  "burgundy",
  "wine",
  "rose",
  "blush",
  "deep-plum",
  "slate-rose",
];

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "UTC",
});

export function formatCommunityDate(date: Date): string {
  return dateFormatter.format(date);
}

export function formatMemberCount(count: number): string {
  return new Intl.NumberFormat("en-US").format(count);
}

export function getCommunityAccent(seed: string): CommunityAccentVariant {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

export function parseCommunityCategory(raw?: string): CommunityCategoryFilter {
  if (!raw || raw === "All") return "All";
  if ((COMMUNITY_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as CommunityCategory;
  }
  return "All";
}

export function parseCommunityScope(raw?: string): CommunityScope {
  if (raw === "mine") return "mine";
  return "all";
}

export function parseCommunityPage(raw?: string): number {
  const parsed = Number.parseInt(raw ?? "1", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return 1;
  return Math.min(
    parsed,
    Math.ceil(COMMUNITIES_MAX_LOADED / COMMUNITIES_PAGE_SIZE),
  );
}

export function escapeLikePattern(value: string): string {
  return value.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_");
}

export function buildCommunityWhere({
  category = "All",
  scope = "all",
  matchingIds,
  viewerUserId,
}: {
  category?: CommunityCategoryFilter;
  scope?: CommunityScope;
  matchingIds?: string[];
  viewerUserId?: string;
}): Prisma.CommunityWhereInput {
  const conditions: Prisma.CommunityWhereInput[] = [];

  if (category !== "All") {
    conditions.push({ category });
  }

  if (scope === "mine") {
    // Always enforce server-authenticated viewerUserId; never accept client userId.
    conditions.push({
      members: {
        some: {
          userId: viewerUserId ?? "__unauthenticated__",
        },
      },
    });
  }

  if (matchingIds !== undefined) {
    conditions.push({ id: { in: matchingIds } });
  }

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { AND: conditions };
}

export function pickAvailableSlug(
  baseSlug: string,
  takenSlugs: ReadonlySet<string>,
): string {
  if (!takenSlugs.has(baseSlug)) return baseSlug;
  let counter = 2;
  while (takenSlugs.has(`${baseSlug}-${counter}`)) {
    counter += 1;
  }
  return `${baseSlug}-${counter}`;
}

export function buildCommunitiesUrl({
  query = "",
  category = "All",
  scope = "all",
  page = 1,
}: {
  query?: string;
  category?: CommunityCategoryFilter;
  scope?: CommunityScope;
  page?: number;
}): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed.length > 0) params.set("q", trimmed);
  if (category !== "All") params.set("category", category);
  if (scope === "mine") params.set("scope", "mine");
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  return qs.length > 0 ? `/communities?${qs}` : "/communities";
}

export function buildCommunityDetailUrl({
  slug,
  query = "",
  sort = "newest",
  page = 1,
}: {
  slug: string;
  query?: string;
  sort?: "newest" | "votes" | "answers";
  page?: number;
}): string {
  const params = new URLSearchParams();
  const trimmed = query.trim();
  if (trimmed.length > 0) params.set("q", trimmed);
  if (sort !== "newest") params.set("sort", sort);
  if (page > 1) params.set("page", String(page));

  const qs = params.toString();
  return qs.length > 0
    ? `/communities/${slug}?${qs}`
    : `/communities/${slug}`;
}

export interface CommunityDatabaseRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  createdAt: Date;
  createdBy: { username: string };
  _count: { members: number };
  members?: { role: CommunityMemberRole }[];
}

export function mapCommunitySummaryRecord(
  row: CommunityDatabaseRow,
): CommunitySummaryItem {
  const viewerRole = row.members?.[0]?.role ?? null;
  const safeCategory: CommunityCategory = (
    COMMUNITY_CATEGORIES as readonly string[]
  ).includes(row.category)
    ? (row.category as CommunityCategory)
    : "Other";

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: safeCategory,
    tags: [...row.tags],
    memberCount: row._count.members,
    viewerRole,
    isMember: viewerRole !== null,
    createdByUsername: row.createdBy.username,
    createdAtIso: row.createdAt.toISOString(),
    createdAtLabel: formatCommunityDate(row.createdAt),
    accent: getCommunityAccent(row.slug),
    monogram: getCommunityMonogram(row.name),
  };
}
