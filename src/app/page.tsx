import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { PublicFooter, PublicHeader } from "@/components/layout";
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
import { CORE_MODULES, HOW_IT_WORKS_STEPS } from "@/config/navigation";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <PublicHeader />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border-subtle">
          <div className="mx-auto grid w-full max-w-[var(--container-page)] items-center gap-12 px-[var(--space-page-x)] py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-24">
            <div className="flex flex-col items-start gap-6">
              <Badge variant="blush">Collaborative Learning Platform</Badge>

              <h1 className="font-display text-display-xl font-bold text-primary">
                Don&apos;t just learn it. Explain it.
              </h1>

              <p className="max-w-xl text-body-lg text-ink-muted">
                ExplainIt brings curious learners, thoughtful mentors, and
                focused study communities into one calm editorial space—where
                understanding deepens every time you put an idea into your own
                words.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/dashboard"
                  className={buttonVariants({ variant: "primary", size: "lg" })}
                >
                  Start Learning
                  <ArrowRightIcon className="size-4" />
                </Link>
                <Link
                  href="#modules"
                  className={buttonVariants({ variant: "outline", size: "lg" })}
                >
                  Explore Communities
                </Link>
              </div>
            </div>

            {/* Restrained editorial principle card (no mock data or fake metrics) */}
            <Card
              variant="elevated"
              className="relative p-7 sm:p-8"
              aria-label="Core learning principle"
            >
              <div className="flex items-center justify-between gap-3 border-b border-border-subtle pb-4">
                <span className="font-mono text-caption uppercase tracking-[0.08em] text-secondary">
                  The Method
                </span>
                <Badge variant="success">
                  <CheckCircleIcon className="size-3.5" />
                  Peer Verified
                </Badge>
              </div>

              <p className="mt-6 font-display text-display-md font-bold text-ink-heading">
                “If you can explain an idea clearly, you truly own it.”
              </p>

              <p className="mt-3 text-body-sm text-ink-muted">
                Every workflow in ExplainIt is structured around turning passive
                reading into durable, articulated knowledge.
              </p>

              <div className="mt-6 rounded-md border border-border-subtle bg-surface-code px-4 py-3 font-mono text-code text-primary">
                question &rarr; explanation &rarr; review &rarr; mastery
              </div>

              <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-border-subtle pt-5 text-start">
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">01</dt>
                  <dd className="mt-0.5 text-body-sm font-medium text-ink-heading">
                    Inquire
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">02</dt>
                  <dd className="mt-0.5 text-body-sm font-medium text-ink-heading">
                    Articulate
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-caption text-ink-subtle">03</dt>
                  <dd className="mt-0.5 text-body-sm font-medium text-ink-heading">
                    Clarify
                  </dd>
                </div>
              </dl>
            </Card>
          </div>
        </section>

        {/* Six Core Modules Section */}
        <section
          id="modules"
          className="scroll-mt-20 border-b border-border-subtle py-[var(--space-section)]"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
            <SectionHeading
              eyebrow="Core Modules"
              title="Six focused spaces for deeper understanding"
              description="Each module supports a distinct moment in how people learn, debug, discuss, and share knowledge."
              align="center"
            />

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {CORE_MODULES.map((module) => (
                <Card
                  key={module.id}
                  className="flex h-full flex-col transition-shadow duration-[var(--duration-normal)] ease-[var(--ease-editorial)] hover:shadow-card-hover"
                >
                  <CardHeader>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-10 items-center justify-center rounded-md border border-border bg-blush/65 text-primary"
                      >
                        <NavGlyph name={module.icon} className="size-5" />
                      </span>
                      <Badge variant="default" className="font-mono">
                        {module.tag}
                      </Badge>
                    </div>
                    <CardTitle>{module.title}</CardTitle>
                    <CardDescription>{module.summary}</CardDescription>
                  </CardHeader>

                  <CardContent className="mt-3 flex-1">
                    <p className="text-body-sm text-ink-muted">
                      {module.detail}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* How ExplainIt Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-b border-border-subtle bg-surface-subtle/55 py-[var(--space-section)]"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
            <SectionHeading
              eyebrow="How It Works"
              title="A calm rhythm from confusion to clarity"
              description="Designed to reward thoughtful writing, structured debugging, and constructive peer review."
            />

            <ol className="mt-12 grid gap-8 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex flex-col gap-3 border-t-2 border-border-strong pt-6"
                >
                  <span className="font-mono text-body-sm font-medium text-secondary">
                    {item.step}
                  </span>
                  <h3 className="font-display text-display-sm font-bold text-ink-heading">
                    {item.title}
                  </h3>
                  <p className="text-body-sm text-ink-muted">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Community-Focused CTA Section */}
        <section
          id="about"
          className="scroll-mt-20 py-[var(--space-section)]"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
            <Card
              variant="blush"
              className="px-6 py-12 text-center sm:px-12 sm:py-16"
            >
              <div className="mx-auto flex max-w-2xl flex-col items-center gap-5">
                <p className="font-mono text-caption font-medium uppercase tracking-[0.08em] text-secondary">
                  Built for Shared Inquiry
                </p>
                <h2 className="font-display text-display-lg font-bold text-primary">
                  Learn better by teaching what you know.
                </h2>
                <p className="max-w-xl text-body text-ink-muted">
                  Whether you are mastering your first concept or guiding a
                  whole community, ExplainIt is designed to make clarity a
                  collective habit.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link
                    href="/dashboard"
                    className={buttonVariants({
                      variant: "primary",
                      size: "lg",
                    })}
                  >
                    Start Learning
                    <ArrowRightIcon className="size-4" />
                  </Link>
                  <Link
                    href="/dashboard"
                    className={buttonVariants({
                      variant: "outline",
                      size: "lg",
                    })}
                  >
                    Preview Workspace Shell
                  </Link>
                </div>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
