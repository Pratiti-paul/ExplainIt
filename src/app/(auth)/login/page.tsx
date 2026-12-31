import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthShell, LoginForm } from "@/features/auth/components";
import { getSafeCallbackUrl } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Log In",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    callbackUrl?: string;
    registered?: string;
    verified?: string;
    reset?: string;
  }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();

  if (user) {
    redirect(getSafeCallbackUrl(params.callbackUrl, "/dashboard"));
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue explaining, learning, and collaborating with your communities."
      footer={
        <>
          New to ExplainIt?{" "}
          <Link
            href="/signup"
            className="font-medium text-primary underline decoration-tertiary underline-offset-4 hover:text-secondary"
          >
            Create an account
          </Link>
        </>
      }
    >
      <LoginForm
        callbackUrl={params.callbackUrl}
        registered={params.registered === "1"}
        verified={params.verified === "1"}
        resetSuccess={params.reset === "1"}
      />
    </AuthShell>
  );
}
