import { siteConfig } from "@/config/site";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        {siteConfig.name}
      </h1>
      <p className="mt-3 text-base text-neutral-600 dark:text-neutral-400 sm:text-lg">
        {siteConfig.tagline}
      </p>
    </main>
  );
}
