"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, CheckCircleIcon, NavGlyph } from "@/components/ui";
import { joinCommunityAction, leaveCommunityAction } from "../actions";
import { formatMemberCount } from "../query-helpers";
import type { CommunitySummaryItem } from "../types";
import { CommunityCover } from "./community-cover";

export interface CommunityCardProps {
  community: CommunitySummaryItem;
  isAuthenticated?: boolean;
}

export function CommunityCard({
  community,
  isAuthenticated = true,
}: CommunityCardProps) {
  const router = useRouter();
  const [isMember, setIsMember] = useState(community.isMember);
  const [role, setRole] = useState(community.viewerRole);
  const [memberCount, setMemberCount] = useState(community.memberCount);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleToggleMembership() {
    if (!isAuthenticated) {
      router.push(
        `/login?callbackUrl=${encodeURIComponent(`/communities/${community.slug}`)}`,
      );
      return;
    }
    if (pending) return;
    setError(null);
    setPending(true);

    try {
      const result = isMember
        ? await leaveCommunityAction({ communityId: community.id })
        : await joinCommunityAction({ communityId: community.id });

      if (!result.success) {
        setError(result.message);
        return;
      }

      setIsMember(result.isMember);
      setRole(result.role);
      setMemberCount(result.memberCount);
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setError("Unable to update membership right now. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface-elevated shadow-card transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] hover:border-border-strong hover:shadow-card-hover">
      <Link
        href={`/communities/${community.slug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="block"
      >
        <CommunityCover accent={community.accent} monogram={community.monogram} />
      </Link>

      <div className="flex flex-1 flex-col gap-3.5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="blush" className="font-mono text-[0.6875rem]">
            {community.category}
          </Badge>
          {role === "OWNER" ? (
            <Badge variant="primary" className="font-mono text-[0.6875rem]">
              Owner
            </Badge>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <h3 className="font-display text-display-sm font-bold leading-snug text-ink-heading">
            <Link
              href={`/communities/${community.slug}`}
              className="rounded-xs transition-colors duration-[var(--duration-fast)] hover:text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {community.name}
            </Link>
          </h3>
          <p className="line-clamp-3 text-body-sm leading-relaxed text-ink-muted">
            {community.description}
          </p>
        </div>

        {community.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {community.tags.slice(0, 4).map((tag) => (
              <span
                key={tag}
                className="rounded-pill border border-border-subtle bg-surface-subtle px-2.5 py-0.5 font-mono text-[0.6875rem] text-ink-muted"
              >
                {tag}
              </span>
            ))}
            {community.tags.length > 4 ? (
              <span className="rounded-pill border border-border-subtle bg-surface px-2 py-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                +{community.tags.length - 4}
              </span>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex flex-col gap-2 border-t border-border-subtle pt-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 text-caption text-ink-subtle">
              <NavGlyph
                name="communities"
                className="size-3.5 shrink-0 text-ink-subtle"
              />
              <span className="font-mono">
                {formatMemberCount(memberCount)}{" "}
                {memberCount === 1 ? "member" : "members"}
              </span>
            </div>

            <Button
              variant={isMember ? "blush" : "primary"}
              size="sm"
              disabled={pending}
              aria-pressed={isMember}
              aria-label={
                isMember
                  ? `Joined ${community.name}. Click to leave.`
                  : `Join ${community.name}`
              }
              onClick={handleToggleMembership}
              className="shrink-0 cursor-pointer"
            >
              {pending ? (
                "Saving..."
              ) : isMember ? (
                <>
                  <CheckCircleIcon className="size-3.5" />
                  Joined
                </>
              ) : (
                "Join"
              )}
            </Button>
          </div>

          {error ? (
            <p role="alert" className="text-caption text-error">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
