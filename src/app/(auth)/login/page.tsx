import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AuthShell,
  DemoLoginSection,
  LoginForm,
} from "@/features/auth/components";
import { getDemoAvailability } from "@/lib/auth/demo";
import { getSafeCallbackUrl } from "@/lib/auth/redirect";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Log In",
};

export const dynamic = "force-dynamic";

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

  const demoAvailability = getDemoAvailability();

  return (
    <AuthShell
      compact
      title="Welcome back"
      subtitle="Pick up where you left off and keep moving towards your learning goals."
      aside={{
        heading: "Make learning progress. Every day.",
        description:
          "A personalized space to learn new skills, explore structured courses, get help when you're stuck, and grow through shared knowledge.",
        processStrip: "learn → explore → practice → grow",
        footer: "Your learning journey, organized in one place.",
      }}
    >
      <LoginForm
        compact
        callbackUrl={params.callbackUrl}
        registered={params.registered === "1"}
        verified={params.verified === "1"}
        resetSuccess={params.reset === "1"}
      />
      <p className="mt-3 text-center text-body-sm text-ink-muted">
        New to ExplainIt?{" "}
        <Link
          href="/signup"
          className="font-medium text-primary underline decoration-tertiary underline-offset-4 hover:text-secondary"
        >
          Create an account
        </Link>
      </p>
      <DemoLoginSection
        studentAvailable={demoAvailability.studentAvailable}
        instructorAvailable={demoAvailability.instructorAvailable}
      />
    </AuthShell>
  );
}
