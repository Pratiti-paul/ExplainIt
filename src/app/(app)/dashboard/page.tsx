import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import {
  ArrowRightIcon,
  Badge,
  buttonVariants,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CheckCircleIcon,
  NavGlyph,
} from "@/components/ui";
import { CORE_MODULES } from "@/config/navigation";
import { requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireAuthenticatedUser("/dashboard");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow={`Signed in as @${user.username}`}
          title={`Welcome, ${user.name}`}
          description="Your authenticated workspace shell is active. Individual feature modules will be connected here in upcoming phases."
        />
        <Badge variant="success" className="self-start sm:self-auto">
          <CheckCircleIcon className="size-3.5" />
          Authenticated
        </Badge>
      </div>

      <Card variant="subtle" className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Editorial Scholar Layout Foundation
            </h2>
            <p className="mt-1.5 text-body-sm text-ink-muted">
              Your session is protected server-side with Auth.js, HTTP-only
              cookies, and database-backed session version checks.
            </p>
          </div>
          <Link
            href="/"
            className={buttonVariants({
              variant: "outline",
              size: "sm",
              className: "self-start sm:self-auto",
            })}
          >
            View Landing Page
          </Link>
        </div>
      </Card>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-display-md font-bold text-ink-heading">
          Planned Modules
        </h2>

        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {CORE_MODULES.map((module) => {
            const cardBody = (
              <>
                <CardHeader>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-9 items-center justify-center rounded-sm border border-border bg-blush/60 text-primary"
                    >
                      <NavGlyph name={module.icon} className="size-4" />
                    </span>
                    <Badge
                      variant={module.href ? "blush" : "default"}
                      className="font-mono"
                    >
                      {module.href ? "Open" : "Planned"}
                    </Badge>
                  </div>
                  <CardTitle>{module.title}</CardTitle>
                  <CardDescription>{module.summary}</CardDescription>
                </CardHeader>
                <CardContent className="mt-3">
                  {module.href ? (
                    <span className="inline-flex items-center gap-1.5 text-caption font-medium text-primary">
                      Open {module.title}
                      <ArrowRightIcon className="size-3.5 transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5" />
                    </span>
                  ) : (
                    <p className="text-caption text-ink-subtle">
                      Route and interactive workflows will be added in a later
                      phase.
                    </p>
                  )}
                </CardContent>
              </>
            );

            if (module.href) {
              return (
                <Link
                  key={module.id}
                  href={module.href}
                  className="group block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Card className="flex h-full flex-col transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:border-border-strong group-hover:shadow-card-hover">
                    {cardBody}
                  </Card>
                </Link>
              );
            }

            return (
              <Card key={module.id} className="flex flex-col">
                {cardBody}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
