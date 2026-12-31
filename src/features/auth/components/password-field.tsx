"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/ui";
import { cn } from "@/lib/cn";

export interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export function PasswordField({
  id,
  label,
  hint,
  error,
  wrapperClassName,
  className,
  ...props
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy =
    [errorId, hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", wrapperClassName)}>
      <label htmlFor={inputId} className="text-body-sm font-medium text-ink">
        {label}
      </label>

      <div className="relative flex items-center">
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            "min-h-10 w-full rounded-md border bg-surface-elevated py-2 ps-3.5 pe-11 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
            error
              ? "border-error focus-visible:outline-error"
              : "border-border hover:border-border-strong",
            className,
          )}
          {...props}
        />

        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute end-1.5 inline-flex size-8 items-center justify-center rounded-sm text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-primary"
        >
          {visible ? (
            <EyeOffIcon className="size-4" />
          ) : (
            <EyeIcon className="size-4" />
          )}
        </button>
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
