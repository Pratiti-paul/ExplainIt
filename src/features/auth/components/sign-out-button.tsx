"use client";

import { signOut } from "next-auth/react";
import { useState } from "react";
import { LogOutIcon } from "@/components/ui";
import { cn } from "@/lib/cn";

export function SignOutButton({
  className,
  onSignedOut,
}: {
  className?: string;
  onSignedOut?: () => void;
}) {
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    onSignedOut?.();
    await signOut({ callbackUrl: "/login" });
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className={cn(
        "flex w-full items-center gap-2 rounded-sm px-3 py-2 text-start text-body-sm text-error transition-colors hover:bg-error-soft disabled:opacity-60",
        className,
      )}
    >
      <LogOutIcon className="size-4 shrink-0" />
      <span>{signingOut ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
