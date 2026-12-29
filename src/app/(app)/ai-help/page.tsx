import type { Metadata } from "next";
import { AiHelpWorkspace } from "@/features/ai-help/components";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "AI Help",
};

export const dynamic = "force-dynamic";

export default async function AiHelpPage() {
  await requireAuthenticatedUser("/ai-help");
  return <AiHelpWorkspace />;
}
