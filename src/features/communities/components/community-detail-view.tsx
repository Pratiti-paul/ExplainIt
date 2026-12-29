"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useRef, useState, type KeyboardEvent } from "react";
import {
  AlertCircleIcon,
  ArrowUpIcon,
  Badge,
  Button,
  buttonVariants,
  Card,
  CheckCircleIcon,
  MessageSquareIcon,
  NavGlyph,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { joinCommunityAction, leaveCommunityAction } from "../actions";
import { formatMemberCount } from "../query-helpers";
import type { CommunityDetailItem, CommunityDetailTab } from "../types";
import { CommunityCover } from "./community-cover";

const TABS: readonly { id: CommunityDetailTab; label: string }[] = [
  { id: "discussions", label: "Discussions" },
  { id: "about", label: "About" },
  { id: "members", label: "Members" },
] as const;

export interface CommunityDetailViewProps {
  community: CommunityDetailItem;
}

export function CommunityDetailView({ community }: CommunityDetailViewProps) {
  const router = useRouter();
  const [isMember, setIsMember] = useState(community.isMember);
  const [viewerRole, setViewerRole] = useState(community.viewerRole);
  const [memberCount, setMemberCount] = useState(community.memberCount);
  const [pending, setPending] = useState(false);
  const [membershipError, setMembershipError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<CommunityDetailTab>("discussions");
  const tabRefs = useRef<
    Partial<Record<CommunityDetailTab, HTMLButtonElement | null>>
  >({});

  const isSoleOwner = viewerRole === "OWNER" && community.ownerCount <= 1;

  async function handleToggleMembership() {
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
                ? community.sampleDiscussions.length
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

        {/* Discussions panel (clearly labeled sample preview for Phase 5B) */}
        <div
          role="tabpanel"
          aria-labelledby="community-tab-discussions"
          hidden={activeTab !== "discussions"}
          tabIndex={activeTab === "discussions" ? 0 : undefined}
        >
          <div className="flex flex-col gap-4 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-caption text-ink-subtle">
                <Badge variant="outline" className="font-mono text-[0.6875rem]">
                  Sample Content
                </Badge>
                <p>
                  Community discussions are not stored in PostgreSQL yet and
                  will be implemented in a future phase.
                </p>
              </div>
              <Link
                href="/questions/ask"
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                })}
              >
                Ask in global Q&amp;A
              </Link>
            </div>

            {community.sampleDiscussions.length > 0 ? (
              <div className="flex flex-col gap-4">
                {community.sampleDiscussions.map((discussion) => (
                  <article
                    key={discussion.id}
                    className="flex flex-col gap-4 rounded-card border border-border bg-surface-elevated p-5 shadow-xs sm:flex-row sm:gap-5 sm:p-6"
                  >
                    <div className="hidden w-16 shrink-0 flex-col items-center gap-2.5 border-e border-border-subtle pe-4 text-center sm:flex">
                      <div className="flex w-full flex-col items-center gap-0.5 rounded-sm border border-border-subtle bg-surface-subtle py-1.5 text-ink-muted">
                        <ArrowUpIcon className="size-3.5" aria-hidden="true" />
                        <span className="font-mono text-caption font-medium leading-none">
                          {discussion.votesCount}
                        </span>
                        <span className="sr-only">votes</span>
                      </div>

                      <div
                        className={
                          discussion.isSolved
                            ? "flex w-full flex-col items-center gap-0.5 rounded-sm border border-success-border bg-success-soft py-1.5 text-success"
                            : "flex w-full flex-col items-center gap-0.5 rounded-sm border border-border-subtle bg-surface-subtle py-1.5 text-ink-muted"
                        }
                      >
                        <MessageSquareIcon
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        <span className="font-mono text-caption font-medium leading-none">
                          {discussion.answersCount}
                        </span>
                        <span className="sr-only">
                          {discussion.answersCount === 1 ? "answer" : "answers"}
                        </span>
                      </div>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-caption font-medium text-primary underline decoration-tertiary/60 underline-offset-4">
                            @{discussion.authorUsername}
                          </span>
                          <span aria-hidden="true" className="text-ink-subtle">
                            &middot;
                          </span>
                          <span className="font-mono text-caption text-ink-subtle">
                            {discussion.postedAtLabel}
                          </span>
                        </div>

                        {discussion.isSolved ? (
                          <Badge variant="success">
                            <CheckCircleIcon className="size-3" />
                            Solved
                          </Badge>
                        ) : null}
                      </div>

                      <p className="break-words font-display text-[1.1875rem] font-bold leading-snug text-ink-heading">
                        {discussion.content}
                      </p>

                      {discussion.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {discussion.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-pill border border-border-subtle bg-surface-subtle px-2.5 py-0.5 font-mono text-[0.6875rem] text-ink-muted"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-4 border-t border-border-subtle pt-3 font-mono text-caption text-ink-muted sm:hidden">
                        <span className="inline-flex items-center gap-1">
                          <ArrowUpIcon
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          {discussion.votesCount}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1",
                            discussion.isSolved ? "text-success" : undefined,
                          )}
                        >
                          <MessageSquareIcon
                            className="size-3.5"
                            aria-hidden="true"
                          />
                          {discussion.answersCount}
                        </span>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Card variant="subtle" className="px-6 py-10 text-center">
                <p className="font-display text-display-sm font-bold text-ink-heading">
                  No discussions yet
                </p>
                <p className="mt-1.5 text-body-sm text-ink-muted">
                  Community discussion posting will be added in a future phase.
                  In the meantime, you can post questions in Ask &amp; Answer.
                </p>
              </Card>
            )}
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
              </dl>
            </Card>
          </div>
        </div>

        {/* Members panel (real database members — public usernames & join dates only) */}
        <div
          role="tabpanel"
          aria-labelledby="community-tab-members"
          hidden={activeTab !== "members"}
          tabIndex={activeTab === "members" ? 0 : undefined}
        >
          <div className="flex flex-col gap-4 pt-6">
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
          </div>
        </div>
      </div>
    </div>
  );
}
