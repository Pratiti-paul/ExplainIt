import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CommunityDetailView } from "@/features/communities/components";
import { fetchCommunityDetailBySlug } from "@/features/communities/queries";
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
      title: community ? community.name : "Community Not Found",
    };
  } catch {
    return { title: "Community" };
  }
}

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await requireAuthenticatedUser(`/communities/${slug}`);
  const community = await fetchCommunityDetailBySlug(slug, user.id);

  if (!community) {
    notFound();
  }

  return <CommunityDetailView community={community} />;
}
