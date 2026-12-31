"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui";
import { resetPasswordSchema } from "@/lib/auth/validation";
import { resetPasswordAction } from "../actions";
import { FormBanner } from "./form-banner";
import { PasswordField } from "./password-field";

export type ResetTokenStatus =
  | "valid"
  | "missing"
  | "invalid_or_expired"
  | "unavailable";

export function ResetPasswordForm({
  token,
  tokenStatus,
}: {
  token: string;
  tokenStatus: ResetTokenStatus;
}) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (completed) {
    return (
      <div className="flex flex-col gap-5">
        <FormBanner
          tone="success"
          message="Your password has been updated and previous sessions have been revoked."
        />
        <Link
          href="/login?reset=1"
          className={buttonVariants({
            variant: "primary",
            size: "lg",
            className: "w-full",
          })}
        >
          Continue to sign in
        </Link>
      </div>
    );
  }

  if (tokenStatus !== "valid") {
    const message =
      tokenStatus === "missing"
        ? "This password reset link is missing a token. Please request a new link."
        : tokenStatus === "unavailable"
          ? "Password reset verification is temporarily unavailable. Check database configuration and try again."
          : "This password reset link is invalid, already used, or has expired.";

    return (
      <div className="flex flex-col gap-5">
        <FormBanner
          tone={tokenStatus === "unavailable" ? "warning" : "error"}
          message={message}
        />
        <Link
          href="/forgot-password"
          className={buttonVariants({
            variant: "outline",
            size: "lg",
            className: "w-full",
          })}
        >
          Request a new reset link
        </Link>
      </div>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setFieldErrors({});

    const parsed = resetPasswordSchema.safeParse({
      token,
      password,
      confirmPassword,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please review the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await resetPasswordAction(parsed.data);

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.message);
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setCompleted(true);
    } catch {
      setFormError("Unable to reset your password right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError ? <FormBanner tone="error" message={formError} /> : null}

      <PasswordField
        label="New password"
        name="password"
        autoComplete="new-password"
        required
        placeholder="Choose a strong new password"
        hint="At least 10 characters with uppercase, lowercase, number, and symbol."
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password?.[0]}
      />

      <PasswordField
        label="Confirm new password"
        name="confirmPassword"
        autoComplete="new-password"
        required
        placeholder="Re-enter your new password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={fieldErrors.confirmPassword?.[0]}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="mt-2 w-full"
      >
        {submitting ? "Updating password..." : "Reset password"}
      </Button>
    </form>
  );
}
