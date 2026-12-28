import type { Metadata } from "next";
import { SectionHeading } from "@/components/common";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Ask & Answer",
};

export const dynamic = "force-dynamic";

export default async function QuestionsPage() {
  const user = await requireAuthenticatedUser("/questions");

  return (
    <div className="flex flex-col gap-8">
      <div className="border-b border-border-subtle pb-6">
        <SectionHeading
          as="h1"
          eyebrow={`Signed in as @${user.username}`}
          title="Ask & Answer"
          description="Clear questions met with structured, peer-reviewed explanations."
        />
      </div>

      <Card variant="subtle" className="max-w-2xl">
        <CardHeader>
          <CardTitle>Question Feed</CardTitle>
          <CardDescription>
            This route is connected and protected. The question feed and
            authoring workflows will be implemented in the next phase.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
