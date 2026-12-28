import type { Metadata } from "next";
import Link from "next/link";
import { validateResetTokenStatus } from "@/features/auth/actions";
import { AuthShell, ResetPasswordForm } from "@/features/auth/components";

export const metadata: Metadata = {
  title: "Choose New Password",
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const params = await searchParams;
  const rawToken = typeof params.token === "string" ? params.token : "";
  const tokenStatus = await validateResetTokenStatus(rawToken);

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use a strong password you have not used on another site. Existing sessions will be signed out."
      footer={
        <>
          Back to{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline decoration-tertiary underline-offset-4 hover:text-secondary"
          >
            Log in
          </Link>
        </>
      }
    >
      <ResetPasswordForm token={rawToken} tokenStatus={tokenStatus} />
    </AuthShell>
  );
}
