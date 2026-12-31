"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { loginSchema } from "@/lib/auth/validation";
import { verifyDevelopmentAccountAction } from "../actions";
import { FormBanner } from "./form-banner";
import { PasswordField } from "./password-field";

export interface DevVerifyAccountFormProps {
  hasPendingAccount: boolean;
}

export function DevVerifyAccountForm({
  hasPendingAccount,
}: DevVerifyAccountFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Record<string, string[] | undefined>
  >({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submitVerification(payload: {
    email?: string;
    password?: string;
  }) {
    setFormError(null);
    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await verifyDevelopmentAccountAction(payload);
      if (!result.success) {
        setFormError(result.message);
        setSubmitting(false);
        return;
      }

      setPassword("");
      setEmail("");
      router.replace("/login?verified=1");
    } catch {
      setFormError("Unable to verify this test account right now.");
      setSubmitting(false);
    }
  }

  async function handlePendingVerify() {
    if (submitting) return;
    await submitVerification({});
  }

  async function handleCredentialVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const parsed = loginSchema.safeParse({
      email,
      password,
      rememberMe: false,
    });
    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please enter a valid email and password for your test account.");
      return;
    }

    await submitVerification({
      email: parsed.data.email,
      password: parsed.data.password,
    });
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-warning-border bg-warning-soft/75 p-4">
      <div className="flex flex-col gap-1">
        <p className="text-body-sm font-semibold text-warning">
          Development Mode — Email delivery is disabled.
        </p>
        <p className="text-body-sm text-ink-muted">
          You can verify this test account locally.
        </p>
      </div>

      {formError ? <FormBanner tone="error" message={formError} /> : null}

      {hasPendingAccount ? (
        <Button
          type="button"
          variant="primary"
          size="md"
          disabled={submitting}
          onClick={handlePendingVerify}
          className="w-full"
        >
          {submitting ? "Verifying..." : "Verify test account"}
        </Button>
      ) : (
        <form
          onSubmit={handleCredentialVerify}
          noValidate
          className="flex flex-col gap-3"
        >
          <p className="text-caption text-ink-muted">
            Confirm the email and password of your existing local test account to
            verify only that account.
          </p>
          <Input
            label="Test account email"
            name="dev-email"
            type="email"
            autoComplete="email"
            required
            placeholder="test@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            error={fieldErrors.email?.[0]}
          />
          <PasswordField
            label="Test account password"
            name="dev-password"
            autoComplete="current-password"
            required
            placeholder="Enter password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            error={fieldErrors.password?.[0]}
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="w-full"
          >
            {submitting ? "Verifying..." : "Verify test account"}
          </Button>
        </form>
      )}
    </div>
  );
}
