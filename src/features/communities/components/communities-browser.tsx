"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { SectionHeading } from "@/components/common";
import {
  AlertCircleIcon,
  Button,
  Card,
  CloseIcon,
  NavGlyph,
  PlusIcon,
  SearchIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { buildCommunitiesUrl } from "../query-helpers";
import {
  COMMUNITY_CATEGORY_FILTERS,
  type CommunityCategoryFilter,
  type CommunityChipItem,
  type CommunityScope,
  type CommunitySummaryItem,
} from "../types";
import { CommunityCard } from "./community-card";
import { CreateCommunityDialog } from "./create-community-dialog";

export interface CommunitiesBrowserProps {
  communities: readonly CommunitySummaryItem[];
  myCommunities: readonly CommunityChipItem[];
  totalCount: number;
  hasMore: boolean;
  page: number;
  query: string;
  category: CommunityCategoryFilter;
  scope: CommunityScope;
  isAuthenticated?: boolean;
  loadError?: string;
}

export function CommunitiesBrowser({
  communities = [],
  myCommunities = [],
  totalCount = 0,
  hasMore = false,
  page = 1,
  query = "",
  category = "All",
  scope = "all",
  isAuthenticated = true,
  loadError,
}: CommunitiesBrowserProps) {
  const safeQuery = typeof query === "string" ? query : "";
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [searchInput, setSearchInput] = useState(safeQuery);
  const [prevQuery, setPrevQuery] = useState(safeQuery);
  const [createOpen, setCreateOpen] = useState(false);

  if (prevQuery !== safeQuery) {
    setPrevQuery(safeQuery);
    setSearchInput(safeQuery);
  }

  function navigateWith(next: {
    query?: string;
    category?: CommunityCategoryFilter;
    scope?: CommunityScope;
    page?: number;
  }) {
    const url = buildCommunitiesUrl({
      query: next.query ?? safeQuery,
      category: next.category ?? category,
      scope: next.scope ?? scope,
      page: next.page ?? 1,
    });
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateWith({ query: searchInput, page: 1 });
  }

  function handleClearSearch() {
    setSearchInput("");
    navigateWith({ query: "", page: 1 });
  }

  function clearFilters() {
    setSearchInput("");
    navigateWith({ query: "", category: "All", scope: "all", page: 1 });
  }

  const showJoinedOnly = scope === "mine";
  const hasActiveFilters =
    safeQuery.trim().length > 0 || category !== "All" || showJoinedOnly;

  function handleOpenCreate() {
    if (!isAuthenticated) {
      router.push("/login?callbackUrl=%2Fcommunities");
      return;
    }
    setCreateOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          title="Communities"
          description="Find your people. Learn together. Grow together."
        />

        <Button
          variant="primary"
          size="md"
          onClick={handleOpenCreate}
          className="w-full shrink-0 cursor-pointer sm:w-auto"
        >
          <PlusIcon className="size-4" />
          Create Community
        </Button>
      </div>

      {/* My Communities compact shelf (visible on default browse view) */}
      {isAuthenticated && !hasActiveFilters && myCommunities.length > 0 ? (
        <section
          aria-labelledby="my-communities-heading"
          className="flex flex-col gap-3 rounded-card border border-border-subtle bg-surface-subtle/70 p-4 sm:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2
                id="my-communities-heading"
                className="font-display text-display-sm font-bold text-ink-heading"
              >
                My Communities
              </h2>
              <span className="rounded-pill border border-border bg-surface-elevated px-2 py-0.5 font-mono text-[0.6875rem] text-primary">
                {myCommunities.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigateWith({ scope: "mine", page: 1 })}
              className="cursor-pointer text-caption font-medium text-primary underline decoration-tertiary/60 underline-offset-4 transition-colors hover:text-secondary hover:decoration-secondary"
            >
              View only joined
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {myCommunities.map((community) => (
              <Link
                key={community.id}
                href={`/communities/${community.slug}`}
                className="inline-flex items-center gap-2 rounded-pill border border-border bg-surface-elevated px-3 py-1.5 text-body-sm font-medium text-ink transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/50 hover:text-primary"
              >
                <span
                  aria-hidden="true"
                  className="inline-flex size-5 items-center justify-center rounded-pill bg-blush font-mono text-[0.625rem] font-semibold text-primary"
                >
                  {community.monogram}
                </span>
                <span>{community.name}</span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {/* Search bar */}
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="relative flex w-full items-center"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-s-4 flex items-center text-ink-subtle"
        >
          <SearchIcon className="size-4" />
        </span>
        <input
          type="search"
          name="q"
          aria-label="Search communities"
          placeholder="Search communities by name, topic, or description..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          className="min-h-12 w-full rounded-lg border border-border bg-surface-elevated py-2.5 ps-11 pe-11 text-body text-ink placeholder:text-ink-subtle/80 shadow-xs transition-colors duration-[var(--duration-fast)] hover:border-border-strong focus-visible:border-ring"
        />
        {searchInput.length > 0 ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={handleClearSearch}
            className="absolute end-2.5 inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-primary"
          >
            <CloseIcon className="size-4" />
          </button>
        ) : null}
      </form>

      {/* Category filters & My Communities filter */}
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Filter communities by category"
          className="flex flex-wrap items-center gap-2"
        >
          {COMMUNITY_CATEGORY_FILTERS.map((option) => {
            const isSelected = category === option;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={isSelected}
                onClick={() => navigateWith({ category: option, page: 1 })}
                className={cn(
                  "min-h-9 cursor-pointer rounded-pill border px-3.5 py-1.5 text-body-sm font-medium transition-colors duration-[var(--duration-fast)]",
                  isSelected
                    ? "border-primary bg-primary text-on-primary shadow-xs"
                    : "border-border bg-surface-elevated text-ink-muted hover:border-border-strong hover:bg-blush/55 hover:text-primary",
                )}
              >
                {option}
              </button>
            );
          })}
        </div>

        {isAuthenticated ? (
          <button
            type="button"
            aria-pressed={showJoinedOnly}
            onClick={() =>
              navigateWith({ scope: showJoinedOnly ? "all" : "mine", page: 1 })
            }
            className={cn(
              "inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-2 self-start rounded-pill border px-3.5 py-1.5 text-body-sm font-medium transition-colors duration-[var(--duration-fast)] lg:self-auto",
              showJoinedOnly
                ? "border-secondary bg-secondary text-on-secondary shadow-xs"
                : "border-border bg-surface-elevated text-primary hover:border-border-strong hover:bg-blush/55",
            )}
          >
            <NavGlyph name="communities" className="size-4" />
            <span>My Communities</span>
            <span
              className={cn(
                "rounded-pill px-1.5 py-0.5 font-mono text-[0.6875rem] leading-none",
                showJoinedOnly
                  ? "bg-on-secondary/20 text-on-secondary"
                  : "bg-blush text-primary",
              )}
            >
              {myCommunities.length}
            </span>
          </button>
        ) : null}
      </div>

      {loadError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-4 py-3 text-body-sm text-error"
        >
          <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
          <p>{loadError}</p>
        </div>
      ) : null}

      {/* Results summary */}
      {!loadError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-subtle">
          <p className="font-mono">
            {totalCount} {totalCount === 1 ? "community" : "communities"}
            {showJoinedOnly ? " joined" : ""}
            {category !== "All" ? ` in ${category}` : ""}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer font-medium text-primary underline decoration-tertiary/60 underline-offset-4 transition-colors hover:text-secondary"
            >
              Reset filters
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Community cards grid */}
      {!loadError && communities.length > 0 ? (
        <div
          className={cn(
            "flex flex-col gap-6 transition-opacity duration-[var(--duration-fast)]",
            isPending ? "opacity-70" : "opacity-100",
          )}
        >
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {communities.map((community) => (
              <CommunityCard
                key={`${community.id}-${community.isMember}-${community.memberCount}-${community.viewerRole ?? "none"}`}
                community={community}
                isAuthenticated={isAuthenticated}
              />
            ))}
          </div>

          {hasMore ? (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="md"
                disabled={isPending}
                onClick={() => navigateWith({ page: page + 1 })}
                className="cursor-pointer"
              >
                {isPending ? "Loading..." : "Load more communities"}
              </Button>
            </div>
          ) : null}
        </div>
      ) : !loadError ? (
        <Card variant="subtle" className="px-6 py-12 text-center">
          <p className="font-display text-display-sm font-bold text-ink-heading">
            {showJoinedOnly && myCommunities.length === 0
              ? "You haven't joined any communities yet"
              : hasActiveFilters
                ? "No communities match your filters"
                : "No communities yet"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-body-sm text-ink-muted">
            {showJoinedOnly && myCommunities.length === 0
              ? "Browse communities and join study circles that match what you are learning."
              : hasActiveFilters
                ? "Try broadening your search term, selecting another category, or creating a new community."
                : "Be the first to start a focused learning community for your peers."}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            {hasActiveFilters ? (
              <Button
                variant="outline"
                size="sm"
                onClick={clearFilters}
                className="cursor-pointer"
              >
                Show all communities
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenCreate}
              className="cursor-pointer"
            >
              <PlusIcon className="size-4" />
              Create Community
            </Button>
          </div>
        </Card>
      ) : null}

      {isAuthenticated ? (
        <CreateCommunityDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
        />
      ) : null}
    </div>
  );
}
