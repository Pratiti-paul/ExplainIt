"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { signupSchema } from "@/lib/auth/validation";
import { registerUserAction } from "../actions";
import { FormBanner } from "./form-banner";
import { PasswordField } from "./password-field";

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);
    setFieldErrors({});

    const payload = {
      name,
      username,
      email,
      password,
      confirmPassword,
      acceptTerms,
    };

    const parsed = signupSchema.safeParse(payload);
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please review the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await registerUserAction(payload);

      if (!result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.message);
        setSubmitting(false);
        return;
      }

      // Clear sensitive form state and guide user to verify email (no auto sign-in).
      setPassword("");
      setConfirmPassword("");
      setName("");
      setUsername("");
      setEmail("");
      setAcceptTerms(false);
      router.replace(
        result.status === "verification_email_failed"
          ? "/verify-email?sent=1&email_failed=1"
          : "/verify-email?sent=1",
      );
    } catch {
      setFormError("Unable to create your account right now. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-2.5">
      {formError ? <FormBanner tone="error" message={formError} className="px-3 py-2 text-caption" /> : null}

      <Input
        label="Full name"
        name="name"
        type="text"
        autoComplete="name"
        required
        placeholder="Ada Lovelace"
        wrapperClassName="gap-1"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={fieldErrors.name?.[0]}
      />

      <Input
        label="Username"
        name="username"
        type="text"
        autoComplete="username"
        required
        placeholder="ada_lovelace"
        hint="3–30 characters: lowercase letters, numbers, hyphens, or underscores."
        wrapperClassName="gap-1"
        value={username}
        onChange={(event) => setUsername(event.target.value.toLowerCase())}
        error={fieldErrors.username?.[0]}
      />

      <Input
        label="Email address"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="you@example.com"
        wrapperClassName="gap-1"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={fieldErrors.email?.[0]}
      />

      <PasswordField
        label="Password"
        name="password"
        autoComplete="new-password"
        required
        placeholder="Create a strong password"
        hint="At least 10 characters with uppercase, lowercase, number, and symbol."
        wrapperClassName="gap-1"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={fieldErrors.password?.[0]}
      />

      <PasswordField
        label="Confirm password"
        name="confirmPassword"
        autoComplete="new-password"
        required
        placeholder="Re-enter your password"
        wrapperClassName="gap-1"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={fieldErrors.confirmPassword?.[0]}
      />

      <div className="flex flex-col gap-1 pt-0.5">
        <label className="flex cursor-pointer items-start gap-2.5 text-caption leading-snug text-ink-muted sm:text-body-sm">
          <input
            type="checkbox"
            name="acceptTerms"
            checked={acceptTerms}
            onChange={(event) => setAcceptTerms(event.target.checked)}
            aria-invalid={fieldErrors.acceptTerms ? true : undefined}
            aria-describedby={
              fieldErrors.acceptTerms ? "accept-terms-error" : undefined
            }
            className="mt-0.5 size-4 shrink-0 rounded-xs border-border accent-primary"
          />
          <span>
            I agree to the ExplainIt Terms of Service and Community Guidelines.
          </span>
        </label>
        {fieldErrors.acceptTerms?.[0] ? (
          <p id="accept-terms-error" className="text-caption text-error">
            {fieldErrors.acceptTerms[0]}
          </p>
        ) : null}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={submitting}
        className="mt-1 w-full"
      >
        {submitting ? "Creating account..." : "Create account"}
      </Button>
    </form>
  );
}
