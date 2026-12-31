"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { getSafeCallbackUrl } from "@/lib/auth/redirect";
import { loginSchema } from "@/lib/auth/validation";
import { FormBanner } from "./form-banner";
import { PasswordField } from "./password-field";

export interface LoginFormProps {
  callbackUrl?: string;
  registered?: boolean;
  verified?: boolean;
  resetSuccess?: boolean;
  compact?: boolean;
}

export function LoginForm({
  callbackUrl,
  registered = false,
  verified = false,
  resetSuccess = false,
  compact = false,
}: LoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const safeDestination = getSafeCallbackUrl(callbackUrl, "/dashboard");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setNeedsVerification(false);
    setFieldErrors({});

    const parsed = loginSchema.safeParse({ email, password, rememberMe });
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please fix the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await signIn("credentials", {
        email: parsed.data.email,
        password: parsed.data.password,
        rememberMe: parsed.data.rememberMe ? "true" : "false",
        redirect: false,
        callbackUrl: safeDestination,
      });

      if (result?.error) {
        if (result.error === "EMAIL_NOT_VERIFIED") {
          setNeedsVerification(true);
          setFormError(
            "Please verify your email address before logging in. You can request a new verification link below.",
          );
        } else if (result.error === "RATE_LIMITED") {
          setFormError(
            "Too many sign-in attempts. Please wait a few minutes and try again.",
          );
        } else if (result.error === "RATE_LIMIT_UNAVAILABLE") {
          setFormError(
            "Sign-in is temporarily unavailable. Please try again in a moment.",
          );
        } else if (result.error === "CredentialsSignin") {
          setFormError("Invalid email address or password.");
        } else {
          setFormError(
            "Unable to log in right now due to a temporary service issue. Please try again shortly.",
          );
        }
        setSubmitting(false);
        return;
      }

      setPassword("");
      router.replace(safeDestination);
      router.refresh();
    } catch {
      setFormError("Unable to log in right now. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={compact ? "flex flex-col gap-2.5" : "flex flex-col gap-4"}
    >
      {verified ? (
        <FormBanner
          tone="success"
          message="Your email has been verified. Please sign in to continue."
        />
      ) : null}

      {registered ? (
        <FormBanner
          tone="success"
          message="Your account has been created successfully. Please verify your email and sign in to continue."
        />
      ) : null}

      {resetSuccess ? (
        <FormBanner
          tone="success"
          message="Your password has been reset. Please sign in with your new password."
        />
      ) : null}

      {formError ? <FormBanner tone="error" message={formError} /> : null}

      {needsVerification ? (
        <p className="text-center text-body-sm text-ink-muted">
          Need a fresh link?{" "}
          <Link
            href="/verify-email"
            className="font-medium text-primary underline decoration-tertiary underline-offset-4 hover:text-secondary"
          >
            Resend verification email
          </Link>
        </p>
      ) : null}

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email?.[0]}
      />

      <div className="flex flex-col gap-1.5">
        <PasswordField
          label="Password"
          name="password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={fieldErrors.password?.[0]}
        />
        <div className="flex items-center justify-between gap-3 pt-1">
          <label className="inline-flex cursor-pointer items-center gap-2 text-body-sm text-ink-muted">
            <input
              type="checkbox"
              name="rememberMe"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="size-4 rounded-xs border-border accent-primary"
            />
            <span>Remember this session</span>
          </label>

          <Link
            href="/forgot-password"
            className="text-body-sm font-medium text-secondary transition-colors hover:text-primary"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      <Button
        type="submit"
        variant="primary"
        size={compact ? "md" : "lg"}
        disabled={submitting}
        className={compact ? "mt-1 w-full" : "mt-2 w-full"}
      >
        {submitting ? "Logging in..." : "Log In"}
      </Button>
    </form>
  );
}
