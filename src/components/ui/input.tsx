import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
  wrapperClassName?: string;
}

export function Input({
  id,
  label,
  hint,
  error,
  leadingIcon,
  className,
  wrapperClassName,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="text-body-sm font-medium text-ink"
        >
          {label}
        </label>
      ) : null}

      <div className="relative flex items-center">
        {leadingIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-s-3.5 flex items-center text-ink-subtle"
          >
            {leadingIcon}
          </span>
        ) : null}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "min-h-10 w-full rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
            error
              ? "border-error focus-visible:outline-error"
              : "border-border hover:border-border-strong",
            leadingIcon ? "ps-10" : undefined,
            className,
          )}
          {...props}
        />
      </div>

      {error ? (
        <p id={errorId} className="text-caption text-error">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="text-caption text-ink-subtle">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
