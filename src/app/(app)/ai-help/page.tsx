import type { Metadata } from "next";
import { AiHelpWorkspace } from "@/features/ai-help/components";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "AI Help",
};

export const dynamic = "force-dynamic";

interface AiHelpPageProps {
  searchParams: Promise<{ chat?: string | string[] }>;
}

export default async function AiHelpPage({ searchParams }: AiHelpPageProps) {
  await requireAuthenticatedUser("/ai-help");
  const resolved = await searchParams;
  const rawChat = Array.isArray(resolved.chat) ? resolved.chat[0] : resolved.chat;
  const initialChatId = rawChat?.trim() || null;

  return <AiHelpWorkspace initialChatId={initialChatId} />;
}
