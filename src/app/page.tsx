import Link from "next/link";
import { SectionHeading } from "@/components/common";
import { PublicFooter, PublicHeader } from "@/components/layout";
import {
  ArrowRightIcon,
  buttonVariants,
  Card,
  NavGlyph,
} from "@/components/ui";
import { CORE_MODULES, HOW_IT_WORKS_STEPS } from "@/config/navigation";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-surface text-ink">
      <PublicHeader />

      <main id="main-content" className="flex-1">
        {/* Hero Section */}
        <section className="border-b border-border-subtle">
          <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-[var(--space-page-x)] py-14 text-center sm:py-20">
            <h1 className="font-display text-display-xl font-bold text-primary">
              Don&apos;t just learn it. Explain it.
            </h1>

            <p className="mt-5 max-w-xl text-body-lg text-ink-muted">
              A calm learning platform for structured courses, peer questions,
              focused study communities, and guided AI help.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/signup"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                Start Learning
                <ArrowRightIcon className="h-4 w-4 shrink-0" />
              </Link>
              <Link
                href="/courses"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Explore Courses
              </Link>
            </div>
          </div>
        </section>

        {/* Core Features Section */}
        <section
          id="features"
          className="scroll-mt-20 border-b border-border-subtle py-12 sm:py-16"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
            <SectionHeading
              eyebrow="Core Features"
              title="Everything you need to learn clearly"
              align="center"
            />

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CORE_MODULES.map((feature) => (
                <Link
                  key={feature.id}
                  href={feature.href}
                  className="group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <Card className="flex h-full flex-col gap-3 p-5 transition-all duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:border-border-strong group-hover:shadow-card-hover">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-blush/55 text-primary transition-colors group-hover:bg-blush"
                    >
                      <NavGlyph name={feature.icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-display text-display-sm font-bold text-ink-heading group-hover:text-secondary">
                        {feature.title}
                      </h3>
                      <p className="mt-1.5 text-body-sm leading-relaxed text-ink-muted">
                        {feature.summary}
                      </p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="scroll-mt-20 bg-surface-subtle/50 py-12 sm:py-16"
        >
          <div className="mx-auto w-full max-w-[var(--container-page)] px-[var(--space-page-x)]">
            <SectionHeading
              eyebrow="How It Works"
              title="A simple rhythm for deeper understanding"
              align="center"
            />

            <ol className="mt-8 grid gap-6 sm:grid-cols-3 sm:gap-8">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex flex-col gap-2 border-t-2 border-border-strong pt-4"
                >
                  <span className="font-mono text-caption font-medium text-secondary">
                    {item.step}
                  </span>
                  <h3 className="font-display text-display-sm font-bold text-ink-heading">
                    {item.title}
                  </h3>
                  <p className="text-body-sm leading-relaxed text-ink-muted">
                    {item.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
