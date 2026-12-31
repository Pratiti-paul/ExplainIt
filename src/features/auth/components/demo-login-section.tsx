"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui";
import { FormBanner } from "./form-banner";

export interface DemoLoginSectionProps {
  studentAvailable: boolean;
  instructorAvailable: boolean;
}

type ActiveDemoRole = "student" | "instructor" | null;

export function DemoLoginSection({
  studentAvailable,
  instructorAvailable,
}: DemoLoginSectionProps) {
  const router = useRouter();
  const [activeRole, setActiveRole] = useState<ActiveDemoRole>(null);
  const [error, setError] = useState<string | null>(null);

  const anyBusy = activeRole !== null;
  const anyConfigured = studentAvailable || instructorAvailable;

  async function handleDemoLogin(role: "student" | "instructor") {
    if (anyBusy) return;
    setError(null);
    setActiveRole(role);

    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });

      let payload: { ok?: boolean; redirectTo?: string; error?: string } = {};
      try {
        payload = (await response.json()) as typeof payload;
      } catch {
        // Fallback handled below.
      }

      if (!response.ok || !payload.ok) {
        setError(
          payload.error ??
            "Demo sign-in is temporarily unavailable. Please try again shortly.",
        );
        setActiveRole(null);
        return;
      }

      router.replace(payload.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach demo sign-in right now. Please try again.");
      setActiveRole(null);
    }
  }

  return (
    <section
      aria-labelledby="demo-accounts-heading"
      className="mt-4 border-t border-border-subtle pt-3.5"
    >
      <div className="mb-2.5 text-center">
        <h2
          id="demo-accounts-heading"
          className="font-display text-[1.125rem] font-bold leading-snug text-primary"
        >
          Explore a demo account
        </h2>
        <p className="mt-0.5 text-caption text-ink-muted">
          Experience ExplainIt without creating an account.
        </p>
      </div>

      {error ? (
        <div className="mb-2.5">
          <FormBanner tone="error" message={error} className="px-3 py-2 text-caption" />
        </div>
      ) : null}

      {!anyConfigured ? (
        <div className="mb-2.5">
          <FormBanner
            tone="warning"
            message="Demo accounts are not configured in this environment yet."
            className="px-3 py-2 text-caption"
          />
        </div>
      ) : !studentAvailable || !instructorAvailable ? (
        <div className="mb-2.5">
          <FormBanner
            tone="warning"
            message={
              !studentAvailable
                ? "Student Demo is unavailable because its demo account is missing or collides with a personal account."
                : "Instructor Demo is unavailable because its demo account is missing or collides with a personal account."
            }
            className="px-3 py-2 text-caption"
          />
        </div>
      ) : null}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {/* Student Demo Card */}
        <div className="flex flex-col justify-between gap-2.5 rounded-lg border border-border bg-surface p-3 transition-colors hover:border-border-strong">
          <div>
            <h3 className="font-display text-[1rem] font-bold leading-snug text-primary">
              Student Demo
            </h3>
            <p className="mt-0.5 text-[0.75rem] leading-snug text-ink-muted">
              Explore courses, learning progress, communities and AI-powered
              learning assistance.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={anyBusy || !studentAvailable}
            aria-busy={activeRole === "student"}
            onClick={() => void handleDemoLogin("student")}
            className="w-full"
          >
            {activeRole === "student" ? "Signing in..." : "Explore as Student"}
          </Button>
        </div>

        {/* Instructor Demo Card */}
        <div className="flex flex-col justify-between gap-2.5 rounded-lg border border-border bg-blush/40 p-3 transition-colors hover:border-border-strong">
          <div>
            <h3 className="font-display text-[1rem] font-bold leading-snug text-primary">
              Instructor Demo
            </h3>
            <p className="mt-0.5 text-[0.75rem] leading-snug text-ink-muted">
              Explore course creation, curriculum management and instructor
              tools.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={anyBusy || !instructorAvailable}
            aria-busy={activeRole === "instructor"}
            onClick={() => void handleDemoLogin("instructor")}
            className="w-full"
          >
            {activeRole === "instructor"
              ? "Signing in..."
              : "Explore as Instructor"}
          </Button>
        </div>
      </div>
    </section>
  );
}
