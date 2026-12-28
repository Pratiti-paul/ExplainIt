import type { Metadata } from "next";
import { SectionHeading } from "@/components/common";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Settings",
};

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireAuthenticatedUser("/settings");

  return (
    <div className="flex flex-col gap-8">
      <div className="border-b border-border-subtle pb-6">
        <SectionHeading
          as="h1"
          eyebrow={`@${user.username}`}
          title="Settings"
          description="Manage your ExplainIt account and workspace preferences."
        />
      </div>

      <Card variant="default" className="max-w-2xl">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>
            Your account settings will be expanded in an upcoming phase.
          </CardDescription>
        </CardHeader>
        <CardContent className="mt-4 border-t border-border-subtle pt-4">
          <dl className="flex flex-col gap-1">
            <dt className="text-caption text-ink-subtle">Username</dt>
            <dd className="font-mono text-body-sm font-medium text-primary">
              @{user.username}
            </dd>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
