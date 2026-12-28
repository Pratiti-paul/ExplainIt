import { cn } from "@/lib/cn";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  as?: "h1" | "h2" | "h3";
  align?: "left" | "center";
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  as: HeadingTag = "h2",
  align = "left",
  className,
}: SectionHeadingProps) {
  const isCentered = align === "center";

  const headingSizeClass =
    HeadingTag === "h1"
      ? "text-display-lg"
      : HeadingTag === "h2"
        ? "text-display-md"
        : "text-display-sm";

  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        isCentered ? "mx-auto max-w-2xl items-center text-center" : "max-w-2xl",
        className,
      )}
    >
      {eyebrow ? (
        <p className="font-mono text-caption font-medium uppercase tracking-[0.08em] text-secondary">
          {eyebrow}
        </p>
      ) : null}
      <HeadingTag
        className={cn(
          "font-display font-bold text-ink-heading",
          headingSizeClass,
        )}
      >
        {title}
      </HeadingTag>
      {description ? (
        <p className="text-body text-ink-muted">{description}</p>
      ) : null}
    </div>
  );
}
