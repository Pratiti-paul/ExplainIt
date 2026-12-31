"use client";

import { unstable_rethrow } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AlertCircleIcon, Button, CloseIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { createCommunityAction } from "../actions";
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_MAX_TAGS,
  type CommunityCategory,
  type CreateCommunityErrors,
} from "../types";
import {
  validateCommunityTag,
  validateCreateCommunityForm,
} from "../validation";

export interface CreateCommunityDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CreateCommunityDialog({
  open,
  onClose,
}: CreateCommunityDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const nameId = useId();
  const nameErrorId = `${nameId}-error`;
  const descriptionId = useId();
  const descriptionErrorId = `${descriptionId}-error`;
  const categoryId = useId();
  const categoryErrorId = `${categoryId}-error`;
  const tagInputId = useId();
  const tagHintId = `${tagInputId}-hint`;
  const tagErrorId = `${tagInputId}-error`;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CommunityCategory>("Computer Science");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<CreateCommunityErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function resetForm() {
    setName("");
    setDescription("");
    setCategory("Computer Science");
    setTags([]);
    setTagInput("");
    setErrors({});
    setFormError(null);
    setSubmitting(false);
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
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
        dialog?.close();
      }
      pressedOutside = false;
    }

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  function handleDialogClose() {
    resetForm();
    onClose();
  }

  function addTagFromInput(raw: string) {
    const result = validateCommunityTag(raw, tags);
    if (!result.valid) {
      setErrors((prev) => ({ ...prev, tags: result.error }));
      return;
    }
    setTags((prev) => [...prev, result.tag]);
    setTagInput("");
    setErrors((prev) => ({ ...prev, tags: undefined }));
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (tagInput.trim().length > 0) {
        addTagFromInput(tagInput);
      }
    } else if (
      event.key === "Backspace" &&
      tagInput.length === 0 &&
      tags.length > 0
    ) {
      setTags((prev) => prev.slice(0, -1));
      setErrors((prev) => ({ ...prev, tags: undefined }));
    }
  }

  function removeTag(tagToRemove: string) {
    setTags((prev) => prev.filter((tag) => tag !== tagToRemove));
    setErrors((prev) => ({ ...prev, tags: undefined }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);

    let nextTags = [...tags];
    const pendingTag = tagInput.trim();
    if (pendingTag.length > 0) {
      const tagCheck = validateCommunityTag(pendingTag, nextTags);
      if (!tagCheck.valid) {
        setErrors((prev) => ({ ...prev, tags: tagCheck.error }));
        return;
      }
      nextTags = [...nextTags, tagCheck.tag];
      setTags(nextTags);
      setTagInput("");
    }

    const validation = validateCreateCommunityForm({
      name,
      description,
      category,
      tags: nextTags,
    });

    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const result = await createCommunityAction(validation.data);
      // On success the Server Action redirects to /communities/[slug].
      setErrors({
        name: result.fieldErrors?.name?.[0],
        description: result.fieldErrors?.description?.[0],
        category: result.fieldErrors?.category?.[0],
        tags: result.fieldErrors?.tags?.[0],
      });
      setFormError(result.message);
    } catch (error) {
      unstable_rethrow(error);
      setFormError("Unable to create this community right now. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleDialogClose}
      className="m-auto w-[min(100%-1.5rem,36rem)] max-h-[calc(100svh-2rem)] overflow-y-auto rounded-card border border-border bg-surface-elevated p-0 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex items-start justify-between gap-3 border-b border-border-subtle px-4 py-4 sm:px-6 sm:py-5">
        <div>
          <h1
            id={titleId}
            className="font-display text-display-md font-bold text-ink-heading"
          >
            Create Community
          </h1>
          <p className="mt-1 text-body-sm text-ink-muted">
            Start a focused study space. You will automatically become the
            community owner.
          </p>
        </div>
        <button
          type="button"
          aria-label="Close Create Community dialog"
          disabled={submitting}
          onClick={() => dialogRef.current?.close()}
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-primary disabled:opacity-50"
        >
          <CloseIcon className="size-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-4 sm:p-6">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-3.5 py-3 text-body-sm text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p className="leading-snug">{formError}</p>
          </div>
        ) : null}

        {/* Community name */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={nameId}
            className="text-body-sm font-medium text-ink"
          >
            Community name
          </label>
          <input
            id={nameId}
            type="text"
            required
            autoFocus
            disabled={submitting}
            placeholder="e.g. Systems Programming Guild"
            value={name}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? nameErrorId : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
            }}
            className={cn(
              "min-h-10 w-full rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors focus-visible:border-ring disabled:opacity-60",
              errors.name
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          />
          {errors.name ? (
            <p
              id={nameErrorId}
              className="flex items-center gap-1.5 text-caption text-error"
            >
              <AlertCircleIcon className="size-3.5 shrink-0" />
              {errors.name}
            </p>
          ) : null}
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={descriptionId}
            className="text-body-sm font-medium text-ink"
          >
            Description
          </label>
          <textarea
            id={descriptionId}
            required
            rows={4}
            disabled={submitting}
            placeholder="What will members learn, discuss, and explore together?"
            value={description}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? descriptionErrorId : undefined}
            onChange={(event) => {
              setDescription(event.target.value);
              if (errors.description) {
                setErrors((prev) => ({ ...prev, description: undefined }));
              }
            }}
            className={cn(
              "min-h-24 w-full resize-y rounded-md border bg-surface-elevated px-3.5 py-2.5 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/80 transition-colors focus-visible:border-ring disabled:opacity-60",
              errors.description
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          />
          {errors.description ? (
            <p
              id={descriptionErrorId}
              className="flex items-center gap-1.5 text-caption text-error"
            >
              <AlertCircleIcon className="size-3.5 shrink-0" />
              {errors.description}
            </p>
          ) : null}
        </div>

        {/* Category */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={categoryId}
            className="text-body-sm font-medium text-ink"
          >
            Category
          </label>
          <select
            id={categoryId}
            required
            disabled={submitting}
            value={category}
            aria-invalid={errors.category ? true : undefined}
            aria-describedby={errors.category ? categoryErrorId : undefined}
            onChange={(event) => {
              setCategory(event.target.value as CommunityCategory);
              if (errors.category) {
                setErrors((prev) => ({ ...prev, category: undefined }));
              }
            }}
            className={cn(
              "min-h-10 w-full rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink transition-colors focus-visible:border-ring disabled:opacity-60",
              errors.category
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          >
            {COMMUNITY_CATEGORIES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          {errors.category ? (
            <p
              id={categoryErrorId}
              className="flex items-center gap-1.5 text-caption text-error"
            >
              <AlertCircleIcon className="size-3.5 shrink-0" />
              {errors.category}
            </p>
          ) : null}
        </div>

        {/* Tags */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label
              htmlFor={tagInputId}
              className="text-body-sm font-medium text-ink"
            >
              Tags
            </label>
            <span className="font-mono text-caption text-ink-subtle">
              {tags.length}/{COMMUNITY_MAX_TAGS}
            </span>
          </div>
          <p id={tagHintId} className="text-caption text-ink-subtle">
            Optional. Press Enter or comma to add up to {COMMUNITY_MAX_TAGS} tags.
          </p>

          <div className="flex gap-2">
            <input
              id={tagInputId}
              type="text"
              placeholder={
                tags.length >= COMMUNITY_MAX_TAGS
                  ? "Maximum tags reached"
                  : "e.g. Algorithms"
              }
              disabled={submitting || tags.length >= COMMUNITY_MAX_TAGS}
              value={tagInput}
              aria-invalid={errors.tags ? true : undefined}
              aria-describedby={[tagHintId, errors.tags ? tagErrorId : ""]
                .filter(Boolean)
                .join(" ")}
              onChange={(event) => {
                setTagInput(event.target.value);
                if (errors.tags) {
                  setErrors((prev) => ({ ...prev, tags: undefined }));
                }
              }}
              onKeyDown={handleTagKeyDown}
              className={cn(
                "min-h-10 flex-1 rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
                errors.tags
                  ? "border-error focus-visible:outline-error"
                  : "border-border hover:border-border-strong",
              )}
            />
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={
                submitting ||
                tags.length >= COMMUNITY_MAX_TAGS ||
                tagInput.trim().length === 0
              }
              onClick={() => addTagFromInput(tagInput)}
              className="shrink-0 cursor-pointer"
            >
              Add
            </Button>
          </div>

          {tags.length > 0 ? (
            <div className="mt-1 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-pill border border-border bg-blush/65 py-1 ps-3 pe-1.5 font-mono text-caption text-primary"
                >
                  {tag}
                  <button
                    type="button"
                    disabled={submitting}
                    aria-label={`Remove tag ${tag}`}
                    onClick={() => removeTag(tag)}
                    className="inline-flex size-5 cursor-pointer items-center justify-center rounded-pill text-primary/75 transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                  >
                    <CloseIcon className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          ) : null}

          {errors.tags ? (
            <p
              id={tagErrorId}
              className="flex items-center gap-1.5 text-caption text-error"
            >
              <AlertCircleIcon className="size-3.5 shrink-0" />
              {errors.tags}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-border-subtle pt-5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            size="md"
            disabled={submitting}
            onClick={() => dialogRef.current?.close()}
            className="w-full cursor-pointer sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="w-full cursor-pointer sm:w-auto"
          >
            {submitting ? "Creating..." : "Create Community"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
