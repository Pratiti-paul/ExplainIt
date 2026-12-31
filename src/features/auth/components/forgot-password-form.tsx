"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { forgotPasswordSchema } from "@/lib/auth/validation";
import { requestPasswordResetAction } from "../actions";
import { FormBanner } from "./form-banner";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | undefined>();
  const [banner, setBanner] = useState<{
    tone: "error" | "success" | "warning";
    message: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFieldError(undefined);
    setBanner(null);

    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      setFieldError(parsed.error.flatten().fieldErrors.email?.[0]);
      return;
    }

    setSubmitting(true);

    try {
      const result = await requestPasswordResetAction(parsed.data);

      if (!result.success) {
        setFieldError(result.fieldErrors?.email?.[0]);
        setBanner({ tone: "error", message: result.message });
        return;
      }

      if (result.status === "email_unavailable") {
        setBanner({ tone: "warning", message: result.message });
        return;
      }

      setBanner({ tone: "success", message: result.message });
      setEmail("");
    } catch {
      setBanner({
        tone: "error",
        message: "Unable to process your request right now. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {banner ? (
        <FormBanner tone={banner.tone} message={banner.message} />
      ) : null}

      <Input
        label="Registered email address"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        hint="For your privacy, we never confirm whether an email address is registered."
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldError}
      />

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={submitting}
        className="mt-2 w-full"
      >
        {submitting ? "Sending request..." : "Send reset link"}
      </Button>
    </form>
  );
}
