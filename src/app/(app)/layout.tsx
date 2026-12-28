import type { ReactNode } from "react";
import { AppShell } from "@/components/layout";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await requireAuthenticatedUser("/dashboard");
  return <AppShell user={user}>{children}</AppShell>;
}
