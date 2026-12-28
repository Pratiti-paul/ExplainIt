import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { AskQuestionForm } from "@/features/questions/components";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ask a Question",
};

export const dynamic = "force-dynamic";

export default async function AskQuestionPage() {
  await requireAuthenticatedUser("/questions/ask");

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div>
        <Link
          href="/questions"
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to Ask &amp; Answer
        </Link>
      </div>

      <SectionHeading
        as="h1"
        title="Ask a Question"
        description="Share what you're curious about. Someone in the community might know the answer."
      />

      <AskQuestionForm />
    </div>
  );
}
