import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/common";
import {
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

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          eyebrow="Workspace Shell"
          title="Dashboard"
          description="This placeholder view demonstrates the reusable authenticated application shell. Individual feature workflows, authentication, and data sources will be connected in upcoming phases."
        />
        <Badge variant="success" className="self-start sm:self-auto">
          <CheckCircleIcon className="size-3.5" />
          Shell Ready
        </Badge>
      </div>

      <Card variant="subtle" className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Editorial Scholar Layout Foundation
            </h2>
            <p className="mt-1.5 text-body-sm text-ink-muted">
              Navigation, breadcrumb title, search input, notification trigger,
              and profile menu are wired to the shared design tokens and ready
              to host future pages under the same route group.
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
          {CORE_MODULES.map((module) => (
            <Card key={module.id} className="flex flex-col">
              <CardHeader>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-9 items-center justify-center rounded-sm border border-border bg-blush/60 text-primary"
                  >
                    <NavGlyph name={module.icon} className="size-4" />
                  </span>
                  <Badge variant="default" className="font-mono">
                    Planned
                  </Badge>
                </div>
                <CardTitle>{module.title}</CardTitle>
                <CardDescription>{module.summary}</CardDescription>
              </CardHeader>
              <CardContent className="mt-3">
                <p className="text-caption text-ink-subtle">
                  Route and interactive workflows will be added in a later
                  phase.
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
