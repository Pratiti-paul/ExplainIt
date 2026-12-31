import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui";
import {
  AuthShell,
  DevVerifyAccountForm,
  FormBanner,
  ResendVerificationForm,
} from "@/features/auth/components";
import {
  DEV_VERIFY_COOKIE_NAME,
  isDevelopmentVerificationEnabled,
  verifyDevVerifyCookieValue,
} from "@/lib/auth/dev-verification";

export const metadata: Metadata = {
  title: "Verify Email",
};

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string;
    status?: string;
    sent?: string;
    email_failed?: string;
  }>;
}) {
  const params = await searchParams;

  // Forward direct token visits to the atomic GET route handler.
  if (typeof params.token === "string" && params.token.trim().length > 0) {
    redirect(
      `/api/auth/verify-email?token=${encodeURIComponent(params.token.trim())}`,
    );
  }

  const status = params.status;
  const isSuccess = status === "success";
  const isSent = params.sent === "1";
  const emailFailed = params.email_failed === "1";
  const devModeEnabled = isDevelopmentVerificationEnabled();
  let hasPendingDevAccount = false;

  if (devModeEnabled && !isSuccess) {
    const cookieStore = await cookies();
    const secret = process.env.NEXTAUTH_SECRET?.trim() ?? "";
    hasPendingDevAccount = Boolean(
      verifyDevVerifyCookieValue(
        cookieStore.get(DEV_VERIFY_COOKIE_NAME)?.value,
        secret,
      ),
    );
  }

  let title = "Verify your email";
  let subtitle =
    "Confirm your email address to activate your ExplainIt account before logging in.";
  let banner: { tone: "success" | "error"; message: string } | null = null;

  if (isSuccess) {
    title = "Email verified";
    subtitle =
      "Your email address has been confirmed and your ExplainIt account is ready.";
    banner = {
      tone: "success",
      message:
        "Your email has been verified successfully. Please log in to start learning.",
    };
  } else if (status === "expired") {
    title = "Verification link expired";
    subtitle =
      "For your security, verification links expire after 30 minutes. Request a new one below.";
    banner = {
      tone: "error",
      message: "This verification link has expired. Enter your email to get a new link.",
    };
  } else if (status === "already_used") {
    title = "Link already used";
    subtitle =
      "Verification links are single-use. If your account is already verified, you can log in right away.";
    banner = {
      tone: "error",
      message:
        "This verification link has already been used. Try logging in or request a new link below.",
    };
  } else if (status === "invalid") {
    title = "Invalid verification link";
    subtitle =
      "We couldn't validate that link. Enter your email address to request a fresh verification email.";
    banner = {
      tone: "error",
      message: "This verification link is invalid or malformed.",
    };
  } else if (status === "rate_limited") {
    title = "Too many attempts";
    subtitle = "Please wait a few minutes before trying again.";
    banner = {
      tone: "error",
      message:
        "Too many verification requests from your network. Please wait a moment and try again.",
    };
  } else if (status === "unavailable") {
    title = "Verification temporarily unavailable";
    subtitle = "Please try again in a moment.";
    banner = {
      tone: "error",
      message:
        "We couldn't verify your email right now. Please try again shortly.",
    };
  } else if (isSent && emailFailed) {
    title = "Account created — email pending";
    subtitle =
      "Your account is saved, but we couldn't deliver the verification email right now.";
    banner = {
      tone: "error",
      message:
        "Verification email delivery failed. Please request a new link below once email delivery is available.",
    };
  } else if (isSent) {
    title = "Check your inbox";
    subtitle =
      "We sent a single-use verification link to your email address. It expires in 30 minutes.";
    banner = {
      tone: "success",
      message:
        "Your account has been created. Please verify your email before logging in.",
    };
  }

  return (
    <AuthShell
      title={title}
      subtitle={subtitle}
      footer={
        <>
          Already verified?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline decoration-tertiary underline-offset-4 hover:text-secondary"
          >
            Log in
          </Link>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {banner ? <FormBanner tone={banner.tone} message={banner.message} /> : null}

        {isSuccess ? (
          <Link
            href="/login?verified=1"
            className={buttonVariants({
              variant: "primary",
              size: "lg",
              className: "w-full justify-center",
            })}
          >
            Continue to Log In
          </Link>
        ) : (
          <div className="flex flex-col gap-5">
            {devModeEnabled ? (
              <DevVerifyAccountForm hasPendingAccount={hasPendingDevAccount} />
            ) : null}

            <div className="flex flex-col gap-3">
              <p className="text-body-sm text-ink-muted">
                {devModeEnabled
                  ? "Or test the real email verification flow using Resend:"
                  : "Didn't receive the email or need a new link? Enter your email address below and we'll send a fresh single-use verification link."}
              </p>
              <ResendVerificationForm buttonLabel="Resend Verification Email" />
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  );
}
