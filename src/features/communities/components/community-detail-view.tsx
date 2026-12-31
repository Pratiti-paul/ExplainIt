"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircleIcon,
  Badge,
  Button,
  buttonVariants,
  Card,
  CheckCircleIcon,
  CloseIcon,
  NavGlyph,
  PlusIcon,
  SearchIcon,
} from "@/components/ui";
import { QuestionCard } from "@/features/questions/components";
import type { QuestionItem, QuestionSort } from "@/features/questions/types";
import { cn } from "@/lib/cn";
import {
  joinCommunityAction,
  leaveCommunityAction,
  removeQuestionFromCommunityAction,
} from "../actions";
import { buildCommunityDetailUrl, formatMemberCount } from "../query-helpers";
import type { CommunityDetailItem, CommunityDetailTab } from "../types";
import { CommunityCover } from "./community-cover";

const TABS: readonly { id: CommunityDetailTab; label: string }[] = [
  { id: "discussions", label: "Discussions" },
  { id: "about", label: "About" },
  { id: "members", label: "Members" },
] as const;

export interface CommunityDetailViewProps {
  community: CommunityDetailItem;
  discussions: readonly QuestionItem[];
  discussionsTotalCount: number;
  discussionsHasMore: boolean;
  discussionsPage: number;
  discussionsQuery: string;
  discussionsSort: QuestionSort;
  isAuthenticated?: boolean;
  discussionsLoadError?: string;
}

export function CommunityDetailView({
  community,
  discussions,
  discussionsTotalCount,
  discussionsHasMore,
  discussionsPage,
  discussionsQuery,
  discussionsSort,
  isAuthenticated = true,
  discussionsLoadError,
}: CommunityDetailViewProps) {
  const router = useRouter();
  const [isPendingNav, startTransition] = useTransition();
  const [isMember, setIsMember] = useState(community.isMember);
  const [viewerRole, setViewerRole] = useState(community.viewerRole);
  const [memberCount, setMemberCount] = useState(community.memberCount);
  const [pending, setPending] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CommunityDetailTab>("discussions");
  const [searchInput, setSearchInput] = useState(discussionsQuery);
  const [prevDiscussionsQuery, setPrevDiscussionsQuery] =
    useState(discussionsQuery);
  const [removeTarget, setRemoveTarget] = useState<QuestionItem | null>(null);
  const [removingQuestion, setRemovingQuestion] = useState(false);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const removeDialogRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<
    Partial<Record<CommunityDetailTab, HTMLButtonElement | null>>
  >({});

  if (prevDiscussionsQuery !== discussionsQuery) {
    setPrevDiscussionsQuery(discussionsQuery);
    setSearchInput(discussionsQuery);
  }

  useEffect(() => {
    const dialog = removeDialogRef.current;
    if (!dialog) return;
    if (removeTarget && !dialog.open) dialog.showModal();
    else if (!removeTarget && dialog.open) dialog.close();
  }, [removeTarget]);

  async function confirmRemoveFromCommunity() {
    if (!removeTarget || removingQuestion) return;
    setModerationError(null);
    setRemovingQuestion(true);
    try {
      const result = await removeQuestionFromCommunityAction({
        communityId: community.id,
        questionId: removeTarget.id,
      });
      if (!result.success) {
        setModerationError(result.message);
        return;
      }
      setRemoveTarget(null);
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setModerationError("Unable to remove question right now.");
    } finally {
      setRemovingQuestion(false);
    }
  }

  const isSoleOwner = viewerRole === "OWNER" && community.ownerCount <= 1;

  function navigateDiscussions(next: {
    query?: string;
    sort?: QuestionSort;
    page?: number;
  }) {
    const url = buildCommunityDetailUrl({
      slug: community.slug,
      query: next.query ?? discussionsQuery,
      sort: next.sort ?? discussionsSort,
      page: next.page ?? 1,
    });
    startTransition(() => {
      router.push(url, { scroll: false });
    });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigateDiscussions({ query: searchInput, page: 1 });
  }

  function handleClearSearch() {
    setSearchInput("");
    navigateDiscussions({ query: "", page: 1 });
  }

  function handleToggleTag(tag: string) {
    const isSame =
      discussionsQuery.trim().toLowerCase() === tag.toLowerCase();
    const nextQuery = isSame ? "" : tag;
    setSearchInput(nextQuery);
    navigateDiscussions({ query: nextQuery, page: 1 });
  }

  async function handleToggleMembership() {
    if (!isAuthenticated) {
      router.push(
        `/login?callbackUrl=${encodeURIComponent(`/communities/${community.slug}`)}`,
      );
      return;
    }
    if (pending) return;
    setMembershipError(null);
    setPending(true);

    try {
      const result = isMember
        ? await leaveCommunityAction({ communityId: community.id })
        : await joinCommunityAction({ communityId: community.id });

      if (!result.success) {
        setMembershipError(result.message);
        return;
      }

      setIsMember(result.isMember);
      setViewerRole(result.role);
      setMemberCount(result.memberCount);
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setMembershipError(
        "Unable to update membership right now. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = TABS[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  }

  const askHref = `/questions/ask?community=${encodeURIComponent(community.slug)}`;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <Link
          href="/communities"
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to Communities
        </Link>
      </div>

      {/* Community Hero Banner */}
      <section className="overflow-hidden rounded-card border border-border bg-surface-elevated shadow-card">
        <CommunityCover
          accent={community.accent}
          monogram={community.monogram}
          size="banner"
        />

        <div className="flex flex-col gap-5 p-6 sm:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="blush" className="font-mono text-[0.6875rem]">
                  {community.category}
                </Badge>
                {viewerRole === "OWNER" ? (
                  <Badge variant="primary" className="font-mono text-[0.6875rem]">
                    Owner
                  </Badge>
                ) : null}
                <span className="inline-flex items-center gap-1.5 font-mono text-caption text-ink-subtle">
                  <NavGlyph name="communities" className="size-3.5" />
                  {formatMemberCount(memberCount)}{" "}
                  {memberCount === 1 ? "member" : "members"}
                </span>
              </div>

              <h1 className="font-display text-display-lg font-bold text-ink-heading">
                {community.name}
              </h1>
              <p className="max-w-2xl whitespace-pre-line text-body text-ink-muted">
                {community.description}
              </p>
              <p className="font-mono text-caption text-ink-subtle">
                Created by{" "}
                <span className="font-medium text-primary">
                  @{community.createdByUsername}
                </span>{" "}
                &middot;{" "}
                <time dateTime={community.createdAtIso}>
                  {community.createdAtLabel}
                </time>
              </p>
            </div>

            <div className="flex shrink-0 flex-col items-stretch gap-2 md:items-end">
              <div className="flex flex-wrap items-center gap-2">
                {viewerRole === "OWNER" ? (
                  <Link
                    href={`/communities/${community.slug}/manage`}
                    className={buttonVariants({
                      variant: "outline",
                      size: "md",
                      className: "w-full sm:w-auto",
                    })}
                  >
                    Manage Community
                  </Link>
                ) : null}
                <Button
                  variant={isMember ? "outline" : "primary"}
                  size="md"
                  disabled={pending}
                  aria-pressed={isMember}
                  onClick={handleToggleMembership}
                  className="w-full cursor-pointer sm:w-auto"
                >
                  {pending ? (
                    "Saving..."
                  ) : isMember ? (
                    <>
                      <CheckCircleIcon className="size-4 text-success" />
                      {isSoleOwner ? "Owner (Joined)" : "Leave Community"}
                    </>
                  ) : (
                    "Join Community"
                  )}
                </Button>
              </div>
              {membershipError ? (
                <p
                  role="alert"
                  className="flex max-w-xs items-start gap-1.5 text-caption text-error md:text-end"
                >
                  <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" />
                  <span>{membershipError}</span>
                </p>
              ) : null}
            </div>
          </div>

          {community.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2 border-t border-border-subtle pt-4">
              {community.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/communities?q=${encodeURIComponent(tag)}`}
                  className="rounded-pill border border-border-subtle bg-surface-subtle px-3 py-1 font-mono text-caption text-ink-muted transition-colors hover:border-border-strong hover:bg-blush/55 hover:text-primary"
                >
                  {tag}
                </Link>
              ))}
            </div>
          ) : null}
        </div>
      </section>

      {/* Accessible Navigation Tabs */}
      <div className="flex flex-col">
        <div
          role="tablist"
          aria-label="Community sections"
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {TABS.map((tab, index) => {
            const isSelected = activeTab === tab.id;
            const count =
              tab.id === "discussions"
                ? community.questionsCount
                : tab.id === "members"
                  ? memberCount
                  : null;

            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                id={`community-tab-${tab.id}`}
                type="button"
                role="tab"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-4 py-2.5 text-body-sm font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  isSelected
                    ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-primary after:content-['']"
                    : "text-ink-muted hover:text-primary",
                )}
              >
                <span>{tab.label}</span>
                {count !== null ? (
                  <span className="rounded-pill bg-surface-subtle px-2 py-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Discussions panel (real Ask & Answer questions for this community) */}
        <div
          role="tabpanel"
          aria-labelledby="community-tab-discussions"
          hidden={activeTab !== "discussions"}
          tabIndex={activeTab === "discussions" ? 0 : undefined}
        >
          <div className="flex flex-col gap-5 pt-6">
            {/* Search, Sort, Ask CTA */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                className="relative flex w-full flex-1 items-center"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-s-3.5 flex items-center text-ink-subtle"
                >
                  <SearchIcon className="size-4" />
                </span>
                <input
                  type="search"
                  name="q"
                  aria-label={`Search questions in ${community.name}`}
                  placeholder={`Search in ${community.name}...`}
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  className="min-h-10 w-full rounded-lg border border-border bg-surface-elevated py-2 ps-10 pe-10 text-body-sm text-ink placeholder:text-ink-subtle/80 shadow-xs transition-colors duration-[var(--duration-fast)] hover:border-border-strong focus-visible:border-ring"
                />
                {searchInput.length > 0 ? (
                  <button
                    type="button"
                    aria-label="Clear community search"
                    onClick={handleClearSearch}
                    className="absolute end-2 inline-flex size-7 cursor-pointer items-center justify-center rounded-sm text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-primary"
                  >
                    <CloseIcon className="size-3.5" />
                  </button>
                ) : null}
              </form>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="community-discussion-sort"
                    className="whitespace-nowrap font-mono text-caption text-ink-subtle"
                  >
                    Sort by
                  </label>
                  <select
                    id="community-discussion-sort"
                    value={discussionsSort}
                    onChange={(event) => {
                      const value = event.target.value;
                      if (
                        value === "newest" ||
                        value === "votes" ||
                        value === "answers"
                      ) {
                        navigateDiscussions({ sort: value, page: 1 });
                      }
                    }}
                    className="min-h-10 rounded-md border border-border bg-surface-elevated px-3 py-1.5 text-body-sm text-ink transition-colors hover:border-border-strong focus-visible:border-ring"
                  >
                    <option value="newest">Newest</option>
                    <option value="votes">Most Votes</option>
                    <option value="answers">Most Answers</option>
                  </select>
                </div>

                <Link
                  href={askHref}
                  className={buttonVariants({
                    variant: "primary",
                    size: "md",
                    className: "shrink-0",
                  })}
                >
                  <PlusIcon className="size-4" />
                  Ask Question
                </Link>
              </div>
            </div>

            {discussionsLoadError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-4 py-3 text-body-sm text-error"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                <p>{discussionsLoadError}</p>
              </div>
            ) : null}

            {!discussionsLoadError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-subtle">
                <p className="font-mono">
                  {discussionsTotalCount}{" "}
                  {discussionsTotalCount === 1 ? "question" : "questions"}
                  {discussionsQuery.trim().length > 0
                    ? ` matching "${discussionsQuery.trim()}"`
                    : ""}
                </p>
                {discussionsQuery.trim().length > 0 ? (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="cursor-pointer font-medium text-primary underline decoration-tertiary/60 underline-offset-4 transition-colors hover:text-secondary"
                  >
                    Clear search
                  </button>
                ) : null}
              </div>
            ) : null}

            {!discussionsLoadError && discussions.length > 0 ? (
              <div
                className={cn(
                  "flex flex-col gap-4 transition-opacity duration-[var(--duration-fast)]",
                  isPendingNav ? "opacity-70" : "opacity-100",
                )}
              >
                {discussions.map((question) => (
                  <div key={question.id} className="flex flex-col gap-1.5">
                    <QuestionCard
                      question={question}
                      activeQuery={discussionsQuery}
                      onSelectTag={handleToggleTag}
                      showCommunityLabel={false}
                    />
                    {viewerRole === "OWNER" ? (
                      <div className="flex justify-end px-1">
                        <button
                          type="button"
                          onClick={() => {
                            setModerationError(null);
                            setRemoveTarget(question);
                          }}
                          className="cursor-pointer font-mono text-[0.6875rem] text-ink-subtle underline decoration-border-strong underline-offset-4 transition-colors hover:text-error hover:decoration-error"
                        >
                          Remove from community
                        </button>
                      </div>
                    ) : null}
                  </div>
                ))}

                {discussionsHasMore ? (
                  <div className="flex justify-center pt-2">
                    <Button
                      variant="outline"
                      size="md"
                      disabled={isPendingNav}
                      onClick={() =>
                        navigateDiscussions({ page: discussionsPage + 1 })
                      }
                      className="cursor-pointer"
                    >
                      {isPendingNav ? "Loading..." : "Load more questions"}
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : !discussionsLoadError ? (
              <Card variant="subtle" className="px-6 py-12 text-center">
                <p className="font-display text-display-sm font-bold text-ink-heading">
                  {discussionsQuery.trim().length > 0
                    ? "No matching questions in this community"
                    : "No questions yet"}
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-body-sm text-ink-muted">
                  {discussionsQuery.trim().length > 0
                    ? "Try a different keyword or clear the search to see all questions in this community."
                    : `Start the first conversation in ${community.name}. Questions posted here also appear in the global Ask & Answer feed.`}
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  {discussionsQuery.trim().length > 0 ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleClearSearch}
                      className="cursor-pointer"
                    >
                      Clear search
                    </Button>
                  ) : null}
                  <Link
                    href={askHref}
                    className={buttonVariants({
                      variant: "primary",
                      size: "sm",
                    })}
                  >
                    <PlusIcon className="size-4" />
                    Ask Question
                  </Link>
                </div>
              </Card>
            ) : null}
          </div>
        </div>

        {/* About panel (real database metadata) */}
        <div
          role="tabpanel"
          aria-labelledby="community-tab-about"
          hidden={activeTab !== "about"}
          tabIndex={activeTab === "about" ? 0 : undefined}
        >
          <div className="grid gap-5 pt-6 md:grid-cols-3">
            <Card variant="elevated" className="md:col-span-2">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                About {community.name}
              </h2>
              <p className="mt-3 whitespace-pre-line text-body leading-relaxed text-ink">
                {community.description}
              </p>

              <h3 className="mt-6 font-display text-display-sm font-bold text-ink-heading">
                Community Guidelines
              </h3>
              {community.guidelines.length > 0 ? (
                <ul className="mt-3 flex flex-col gap-2.5 text-body-sm text-ink-muted">
                  {community.guidelines.map((guideline, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-sm border border-border-subtle bg-surface-subtle/60 px-3.5 py-2.5"
                    >
                      <CheckCircleIcon className="mt-0.5 size-4 shrink-0 text-secondary" />
                      <span>{guideline}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-body-sm text-ink-subtle">
                  No guidelines have been published yet.
                </p>
              )}

              <h3 className="mt-6 font-display text-display-sm font-bold text-ink-heading">
                Topics
              </h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {community.tags.length > 0 ? (
                  community.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-pill border border-border bg-surface-subtle px-3 py-1 font-mono text-caption text-ink-muted"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <p className="text-body-sm text-ink-subtle">
                    No tags have been added to this community yet.
                  </p>
                )}
              </div>
            </Card>

            <Card variant="subtle" className="h-fit">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Details
              </h2>
              <dl className="mt-4 flex flex-col gap-3 text-body-sm">
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">
                    Category
                  </dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    {community.category}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">
                    Created by
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-primary">
                    @{community.createdByUsername}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">
                    Created on
                  </dt>
                  <dd className="mt-0.5 font-mono text-ink">
                    <time dateTime={community.createdAtIso}>
                      {community.createdAtLabel}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">
                    Members
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink">
                    {formatMemberCount(memberCount)}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">
                    Questions
                  </dt>
                  <dd className="mt-0.5 font-mono font-medium text-ink">
                    {formatMemberCount(community.questionsCount)}
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </div>

        {/* Members panel (private roster restricted to authenticated users) */}
        <div
          role="tabpanel"
          aria-labelledby="community-tab-members"
          hidden={activeTab !== "members"}
          tabIndex={activeTab === "members" ? 0 : undefined}
        >
          <div className="flex flex-col gap-4 pt-6">
            {!isAuthenticated ? (
              <Card variant="subtle" className="px-6 py-10 text-center">
                <p className="font-display text-display-sm font-bold text-ink-heading">
                  {formatMemberCount(memberCount)}{" "}
                  {memberCount === 1 ? "member" : "members"}
                </p>
                <p className="mx-auto mt-2 max-w-md text-body-sm text-ink-muted">
                  Sign in to view community members, join this study space, and
                  participate in discussions.
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  <Link
                    href={`/login?callbackUrl=${encodeURIComponent(`/communities/${community.slug}`)}`}
                    className={buttonVariants({ variant: "primary", size: "sm" })}
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Sign Up
                  </Link>
                </div>
              </Card>
            ) : (
              <>
                <p className="font-mono text-caption text-ink-subtle">
                  {formatMemberCount(community.members.length)}{" "}
                  {community.members.length === 1 ? "member" : "members"}
                </p>
                {community.members.length > 0 ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {community.members.map((member) => (
                      <Card
                        key={member.id}
                        variant="default"
                        className="flex items-center justify-between gap-3 p-4"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-mono text-body-sm font-medium text-primary">
                            @{member.username}
                          </p>
                          <p className="mt-0.5 font-mono text-caption text-ink-subtle">
                            Joined{" "}
                            <time dateTime={member.joinedAtIso}>
                              {member.joinedAtLabel}
                            </time>
                          </p>
                        </div>
                        <Badge
                          variant={member.role === "OWNER" ? "primary" : "default"}
                          className="shrink-0 font-mono text-[0.6875rem]"
                        >
                          {member.role === "OWNER" ? "Owner" : "Member"}
                        </Badge>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card variant="subtle" className="px-6 py-10 text-center">
                    <p className="text-body-sm text-ink-muted">No members yet.</p>
                  </Card>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {viewerRole === "OWNER" ? (
        <dialog
          ref={removeDialogRef}
          aria-labelledby="detail-remove-question-title"
          onClose={() => setRemoveTarget(null)}
          className="m-auto w-[min(100%-2rem,30rem)] rounded-card border border-border bg-surface-elevated p-6 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
        >
          <h1
            id="detail-remove-question-title"
            className="font-display text-display-sm font-bold text-ink-heading"
          >
            Remove Question from Community?
          </h1>
          <p className="mt-2 text-body-sm text-ink-muted">
            This question will be removed from {community.name} and become a
            global question. Its content, author, answers, and votes will be
            preserved.
          </p>
          {moderationError ? (
            <p role="alert" className="mt-3 text-caption text-error">
              {moderationError}
            </p>
          ) : null}
          <div className="mt-6 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              autoFocus
              disabled={removingQuestion}
              onClick={() => setRemoveTarget(null)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={removingQuestion}
              onClick={confirmRemoveFromCommunity}
              className="cursor-pointer bg-error text-on-primary hover:bg-error/90"
            >
              {removingQuestion ? "Removing..." : "Remove Question"}
            </Button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
