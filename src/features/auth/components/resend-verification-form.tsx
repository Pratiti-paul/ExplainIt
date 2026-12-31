"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { resendVerificationSchema } from "@/lib/auth/validation";
import { resendVerificationEmailAction } from "../actions";
import { FormBanner } from "./form-banner";

export interface ResendVerificationFormProps {
  buttonLabel?: string;
}

export function ResendVerificationForm({
  buttonLabel = "Send Verification Email",
}: ResendVerificationFormProps) {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [banner, setBanner] = useState<{
    tone: "success" | "error" | "warning";
    message: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFieldError(undefined);
    setBanner(null);

    const parsed = resendVerificationSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(
        parsed.error.flatten().fieldErrors.email?.[0] ??
          "Please enter a valid email address.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const result = await resendVerificationEmailAction(parsed.data);
      if (!result.success) {
        setFieldError(result.fieldErrors?.email?.[0]);
        setBanner({ tone: "error", message: result.message });
      } else {
        setBanner({
          tone: result.status === "email_unavailable" ? "warning" : "success",
          message: result.message,
        });
      }
    } catch {
      setBanner({
        tone: "error",
        message: "Unable to send a verification email right now. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {banner ? <FormBanner tone={banner.tone} message={banner.message} /> : null}

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldError}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="w-full"
      >
        {submitting ? "Sending..." : buttonLabel}
      </Button>
    </form>
  );
}
