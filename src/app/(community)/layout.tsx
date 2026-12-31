import type { ReactNode } from "react";
import { AppShell, PublicFooter, PublicHeader } from "@/components/layout";
import { getCurrentUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function CommunitiesLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const user = await getCurrentUser();

  if (user) {
    return <AppShell user={user}>{children}</AppShell>;
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-surface text-ink">
      <PublicHeader />
      <main id="main-content" className="flex-1 py-8 sm:py-10">
        <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
          {children}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
