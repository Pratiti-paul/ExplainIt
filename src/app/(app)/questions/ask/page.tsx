import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { fetchCommunityOptions } from "@/features/communities/queries";
import { AskQuestionForm } from "@/features/questions/components";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ask a Question",
};

export const dynamic = "force-dynamic";

export default async function AskQuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ community?: string }>;
}) {
  await requireAuthenticatedUser("/questions/ask");

  const params = await searchParams;
  const communitySlug =
    typeof params.community === "string" ? params.community.trim() : "";

  const communities = await fetchCommunityOptions();
  const matchedCommunity = communitySlug
    ? communities.find((item) => item.slug === communitySlug) ?? null
    : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <Link
          href={
            matchedCommunity
              ? `/communities/${matchedCommunity.slug}`
              : "/questions"
          }
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          {matchedCommunity
            ? `\u2190 Back to ${matchedCommunity.name}`
            : "\u2190 Back to Ask & Answer"}
        </Link>
      </div>

      <SectionHeading
        as="h1"
        title="Ask a Question"
        description={
          matchedCommunity
            ? `Asking in ${matchedCommunity.name}. Your question will also appear in the global Ask & Answer feed.`
            : "Share what you're curious about. Someone in the community might know the answer."
        }
      />

      <AskQuestionForm
        communities={communities}
        initialCommunityId={matchedCommunity?.id ?? null}
      />
    </div>
  );
}
