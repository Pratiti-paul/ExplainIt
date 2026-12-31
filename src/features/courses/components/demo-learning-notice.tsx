"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { buttonVariants, InfoIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DEMO_LEARNING_NOTICE_COPY } from "../demo-learning-copy";

export interface DemoLearningModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Accessible native `<dialog>` explaining that interactive lesson playback
 * is currently showcased as a demo. Supports Escape key, backdrop click,
 * keyboard focus management, and focus return to the trigger element.
 */
export function DemoLearningModal({ open, onClose }: DemoLearningModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
        confirmButtonRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    let pressedOutside = false;
    function isOutside(event: PointerEvent): boolean {
      if (!dialog) return false;
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    }

    function handlePointerDown(event: PointerEvent) {
      pressedOutside = isOutside(event);
    }

    function handlePointerUp(event: PointerEvent) {
      if (pressedOutside && isOutside(event)) {
        onClose();
      }
      pressedOutside = false;
    }

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, [onClose]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={onClose}
      className="m-auto w-[min(calc(100%-2rem),26rem)] rounded-2xl border border-border bg-surface-elevated p-0 text-ink shadow-modal backdrop:bg-primary/35 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex flex-col items-center gap-4 p-6 text-center sm:p-7">
        <span
          aria-hidden="true"
          className="inline-flex size-12 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
        >
          <InfoIcon className="size-6" />
        </span>

        <div className="flex flex-col gap-2">
          <h2
            id={titleId}
            className="font-display text-display-sm font-bold leading-snug text-primary"
          >
            {DEMO_LEARNING_NOTICE_COPY.title}
          </h2>
          <p
            id={descriptionId}
            className="text-body-sm leading-relaxed text-ink-muted"
          >
            {DEMO_LEARNING_NOTICE_COPY.description}
          </p>
        </div>

        <button
          ref={confirmButtonRef}
          type="button"
          onClick={onClose}
          className={buttonVariants({
            variant: "primary",
            size: "md",
            className: "mt-1 min-w-32 cursor-pointer",
          })}
        >
          {DEMO_LEARNING_NOTICE_COPY.buttonLabel}
        </button>
      </div>
    </dialog>
  );
}

export interface DemoLearningTriggerProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}

/**
 * Reusable trigger button that opens the demo learning notice modal without
 * navigating to a lesson or mutating enrollment/progress data.
 */
export function DemoLearningTrigger({
  children,
  className,
  ariaLabel,
}: DemoLearningTriggerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={ariaLabel}
        className={cn("cursor-pointer", className)}
      >
        {children}
      </button>
      <DemoLearningModal open={open} onClose={() => setOpen(false)} />
    </>
  );
}
