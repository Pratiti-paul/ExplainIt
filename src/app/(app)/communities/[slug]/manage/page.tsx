import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";
import { CommunityManageView } from "@/features/communities/components";
import { fetchCommunityManageData } from "@/features/communities/queries";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const community = await prisma.community.findUnique({
      where: { slug },
      select: { name: true },
    });
    return {
      title: community ? `Manage ${community.name}` : "Community Not Found",
    };
  } catch {
    return { title: "Manage Community" };
  }
}

export default async function ManageCommunityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthenticatedUser(`/communities/${slug}/manage`);
  const result = await fetchCommunityManageData(slug, user.id);

  if (result.status === "not_found") {
    notFound();
  }

  if (result.status === "forbidden") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col py-12">
        <Card variant="default" className="p-8 text-center">
          <CardHeader className="items-center">
            <p className="font-mono text-caption uppercase tracking-[0.08em] text-secondary">
              Restricted
            </p>
            <CardTitle className="text-display-md">
              Owner access required
            </CardTitle>
            <CardDescription className="max-w-md">
              Only owners of {result.communityName} can access community
              settings, member management, and moderation tools.
            </CardDescription>
          </CardHeader>
          <CardContent className="mt-6 flex justify-center">
            <Link
              href={`/communities/${result.slug}`}
              className={buttonVariants({ variant: "primary", size: "md" })}
            >
              Back to {result.communityName}
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <CommunityManageView
      community={result.data}
      currentUsername={user.username}
    />
  );
}
