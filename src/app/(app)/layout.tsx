import type { ReactNode } from "react";
import { AppShell } from "@/components/layout";

export default function AuthenticatedAppLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return <AppShell>{children}</AppShell>;
}
