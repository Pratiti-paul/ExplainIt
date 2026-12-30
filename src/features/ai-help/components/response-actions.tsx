"use client";

import { useEffect, useRef, useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/ui";
import { RESPONSE_FOLLOW_UP_ACTIONS } from "../learning-actions";

export interface ResponseActionsProps {
  content: string;
  disabled?: boolean;
  onFollowUp: (prompt: string) => void;
}

export function ResponseActions({
  content,
  disabled = false,
  onFollowUp,
}: ResponseActionsProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  return (
    <div
      role="group"
      aria-label="Response actions"
      className="mt-1 flex flex-wrap items-center gap-1.5 ps-0 sm:ps-9"
    >
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Response copied" : "Copy response"}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-pill border border-border-subtle bg-surface-elevated px-2.5 py-1 text-caption text-ink-muted transition-colors duration-[var(--duration-fast)] hover:border-border hover:bg-blush/35 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {copied ? (
          <>
            <CheckIcon className="size-3.5 text-success" />
            <span className="font-medium text-success">Copied</span>
          </>
        ) : (
          <>
            <CopyIcon className="size-3.5" />
            <span>Copy response</span>
          </>
        )}
      </button>

      {RESPONSE_FOLLOW_UP_ACTIONS.map((action) => (
        <button
          key={action.id}
          type="button"
          disabled={disabled}
          aria-label={action.ariaLabel}
          onClick={() => onFollowUp(action.prompt)}
          className="inline-flex cursor-pointer items-center rounded-pill border border-border-subtle bg-surface-elevated px-2.5 py-1 text-caption text-ink-muted transition-colors duration-[var(--duration-fast)] hover:border-border hover:bg-blush/35 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {action.label}
        </button>
      ))}
    </div>
  );
}
