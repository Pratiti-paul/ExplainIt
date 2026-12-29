"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircleIcon,
  Button,
  buttonVariants,
  Card,
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  NavGlyph,
  SearchIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { createQuestionAction } from "../actions";
import type { QuestionFieldErrors } from "../service";
import {
  createQuestionSchema,
  QUESTION_MAX_TAGS,
  validateSingleTag,
} from "../validation";

export interface AskCommunityOption {
  id: string;
  slug: string;
  name: string;
  category: string;
}

export interface AskQuestionFormProps {
  communities?: readonly AskCommunityOption[];
  initialCommunityId?: string | null;
}

export function AskQuestionForm({
  communities = [],
  initialCommunityId = null,
}: AskQuestionFormProps) {
  const contentId = useId();
  const contentErrorId = `${contentId}-error`;
  const tagsId = useId();
  const tagsHintId = `${tagsId}-hint`;
  const tagsErrorId = `${tagsId}-error`;
  const communityLabelId = useId();
  const communityErrorId = `${communityLabelId}-error`;
  const communitySearchId = useId();
  const communityPickerRef = useRef<HTMLDivElement>(null);

  const [content, setContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagError, setTagError] = useState<string | undefined>();
  const [selectedCommunityId, setSelectedCommunityId] = useState<string | null>(
    initialCommunityId &&
      communities.some((item) => item.id === initialCommunityId)
      ? initialCommunityId
      : null,
  );
  const [communityMenuOpen, setCommunityMenuOpen] = useState(false);
  const [communitySearch, setCommunitySearch] = useState("");
  const [fieldErrors, setFieldErrors] = useState<QuestionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedCommunity = useMemo(
    () => communities.find((item) => item.id === selectedCommunityId) ?? null,
    [communities, selectedCommunityId],
  );

  const filteredCommunities = useMemo(() => {
    const normalized = communitySearch.trim().toLowerCase();
    if (!normalized) return communities;
    return communities.filter(
      (item) =>
        item.name.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized),
    );
  }, [communities, communitySearch]);

  useEffect(() => {
    if (!communityMenuOpen) return;

    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setCommunityMenuOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        communityPickerRef.current &&
        !communityPickerRef.current.contains(event.target as Node)
      ) {
        setCommunityMenuOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [communityMenuOpen]);

  function addTag(raw: string) {
    const check = validateSingleTag(raw, tags);
    if (!check.valid) {
      setTagError(check.error);
      return;
    }

    setTags((current) => [...current, check.tag]);
    setTagInput("");
    setTagError(undefined);
    setFieldErrors((current) => ({ ...current, tags: undefined }));
  }

  function removeTag(tagToRemove: string) {
    setTags((current) => current.filter((tag) => tag !== tagToRemove));
    setTagError(undefined);
    setFieldErrors((current) => ({ ...current, tags: undefined }));
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (tagInput.trim().length > 0) {
        addTag(tagInput);
      }
      return;
    }

    if (event.key === "Backspace" && tagInput.length === 0 && tags.length > 0) {
      setTags((current) => current.slice(0, -1));
      setTagError(undefined);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    setTagError(undefined);
    setFieldErrors({});

    let finalTags = tags;
    if (tagInput.trim().length > 0) {
      const pendingCheck = validateSingleTag(tagInput, tags);
      if (!pendingCheck.valid) {
        setTagError(pendingCheck.error);
        setFormError("Please review the highlighted fields and try again.");
        return;
      }
      finalTags = [...tags, pendingCheck.tag];
      setTags(finalTags);
      setTagInput("");
    }

    const parsed = createQuestionSchema.safeParse({
      content,
      tags: finalTags,
      communityId: selectedCommunityId,
    });

    if (!parsed.success) {
      setFieldErrors(parsed.error.flatten().fieldErrors);
      setFormError("Please review the highlighted fields and try again.");
      return;
    }

    setSubmitting(true);

    try {
      const result = await createQuestionAction(parsed.data);
      if (result && !result.success) {
        if (result.fieldErrors) {
          setFieldErrors(result.fieldErrors);
        }
        setFormError(result.message);
        setSubmitting(false);
      }
    } catch (error) {
      unstable_rethrow(error);
      setFormError(
        "Unable to publish your question right now. Please try again.",
      );
      setSubmitting(false);
    }
  }

  const displayedTagError = tagError ?? fieldErrors.tags?.[0];
  const initialCommunity =
    initialCommunityId
      ? communities.find((item) => item.id === initialCommunityId) ?? null
      : null;
  const cancelHref = initialCommunity
    ? `/communities/${initialCommunity.slug}`
    : "/questions";

  return (
    <Card variant="elevated" className="p-6 sm:p-8">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-md border border-error-border bg-error-soft px-3.5 py-3 text-body-sm text-error"
          >
            <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            <p className="leading-snug">{formError}</p>
          </div>
        ) : null}

        {/* A. Single question input */}
        <div className="flex flex-col gap-2">
          <label
            htmlFor={contentId}
            className="font-display text-display-sm font-bold text-ink-heading"
          >
            What is your question?
          </label>
          <textarea
            id={contentId}
            name="content"
            required
            rows={10}
            placeholder="Write your question here..."
            aria-invalid={fieldErrors.content ? true : undefined}
            aria-describedby={
              fieldErrors.content ? contentErrorId : undefined
            }
            value={content}
            onChange={(event) => {
              setContent(event.target.value);
              if (fieldErrors.content) {
                setFieldErrors((current) => ({
                  ...current,
                  content: undefined,
                }));
              }
            }}
            className={cn(
              "min-h-60 w-full resize-y rounded-md border bg-surface-elevated px-4 py-3 text-body leading-relaxed text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] ease-[var(--ease-editorial)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
              fieldErrors.content
                ? "border-error focus-visible:outline-error"
                : "border-border hover:border-border-strong",
            )}
          />
          {fieldErrors.content?.[0] ? (
            <p id={contentErrorId} className="text-caption text-error">
              {fieldErrors.content[0]}
            </p>
          ) : null}
        </div>

        {/* B. Optional searchable community selector */}
        <div ref={communityPickerRef} className="relative flex flex-col gap-2">
          <span
            id={communityLabelId}
            className="text-body-sm font-medium text-ink"
          >
            Post in Community{" "}
            <span className="font-normal text-ink-subtle">(optional)</span>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-labelledby={communityLabelId}
              aria-expanded={communityMenuOpen}
              aria-describedby={
                fieldErrors.communityId ? communityErrorId : undefined
              }
              disabled={submitting}
              onClick={() => setCommunityMenuOpen((open) => !open)}
              className={cn(
                "flex min-h-10 flex-1 cursor-pointer items-center justify-between gap-2 rounded-md border bg-surface-elevated px-3.5 py-2 text-start text-body-sm transition-colors duration-[var(--duration-fast)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
                fieldErrors.communityId
                  ? "border-error"
                  : "border-border hover:border-border-strong",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <NavGlyph
                  name="communities"
                  className={cn(
                    "size-4 shrink-0",
                    selectedCommunity ? "text-primary" : "text-ink-subtle",
                  )}
                />
                {selectedCommunity ? (
                  <span className="truncate font-medium text-primary">
                    {selectedCommunity.name}
                    <span className="ms-2 font-mono text-caption font-normal text-ink-subtle">
                      {selectedCommunity.category}
                    </span>
                  </span>
                ) : (
                  <span className="text-ink-subtle">
                    Global (no community selected)
                  </span>
                )}
              </span>
              <ChevronDownIcon
                className={cn(
                  "size-4 shrink-0 text-ink-subtle transition-transform duration-[var(--duration-fast)]",
                  communityMenuOpen ? "rotate-180" : undefined,
                )}
              />
            </button>

            {selectedCommunity ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                aria-label="Clear selected community"
                disabled={submitting}
                onClick={() => {
                  setSelectedCommunityId(null);
                  setFieldErrors((current) => ({
                    ...current,
                    communityId: undefined,
                  }));
                }}
                className="shrink-0 cursor-pointer px-3"
              >
                <CloseIcon className="size-4" />
              </Button>
            ) : null}
          </div>

          {communityMenuOpen ? (
            <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-lg border border-border bg-surface-elevated shadow-popover">
              <div className="border-b border-border-subtle p-2.5">
                <div className="relative flex items-center">
                  <SearchIcon
                    className="pointer-events-none absolute inset-s-3 size-4 text-ink-subtle"
                    aria-hidden="true"
                  />
                  <label htmlFor={communitySearchId} className="sr-only">
                    Search communities
                  </label>
                  <input
                    id={communitySearchId}
                    type="search"
                    autoFocus
                    placeholder="Search communities..."
                    value={communitySearch}
                    onChange={(event) => setCommunitySearch(event.target.value)}
                    className="min-h-9 w-full rounded-sm border border-border bg-surface-subtle/60 py-1.5 ps-9 pe-3 text-body-sm text-ink placeholder:text-ink-subtle/80 focus-visible:border-ring"
                  />
                </div>
              </div>

              <ul
                aria-label="Available communities"
                className="max-h-60 overflow-y-auto p-1.5"
              >
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCommunityId(null);
                      setCommunityMenuOpen(false);
                      setCommunitySearch("");
                      setFieldErrors((current) => ({
                        ...current,
                        communityId: undefined,
                      }));
                    }}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-3 py-2 text-start text-body-sm transition-colors",
                      selectedCommunityId === null
                        ? "bg-blush/65 font-medium text-primary"
                        : "text-ink-muted hover:bg-surface-subtle hover:text-primary",
                    )}
                  >
                    <span>Global (no community)</span>
                    {selectedCommunityId === null ? (
                      <CheckCircleIcon className="size-4 shrink-0 text-primary" />
                    ) : null}
                  </button>
                </li>

                {filteredCommunities.length > 0 ? (
                  filteredCommunities.map((community) => {
                    const isSelected = selectedCommunityId === community.id;
                    return (
                      <li key={community.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCommunityId(community.id);
                            setCommunityMenuOpen(false);
                            setCommunitySearch("");
                            setFieldErrors((current) => ({
                              ...current,
                              communityId: undefined,
                            }));
                          }}
                          className={cn(
                            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-sm px-3 py-2 text-start text-body-sm transition-colors",
                            isSelected
                              ? "bg-blush/65 font-medium text-primary"
                              : "text-ink hover:bg-surface-subtle hover:text-primary",
                          )}
                        >
                          <span className="min-w-0 truncate">
                            <span className="font-medium">{community.name}</span>
                            <span className="ms-2 font-mono text-caption text-ink-subtle">
                              {community.category}
                            </span>
                          </span>
                          {isSelected ? (
                            <CheckCircleIcon className="size-4 shrink-0 text-primary" />
                          ) : null}
                        </button>
                      </li>
                    );
                  })
                ) : (
                  <li className="px-3 py-4 text-center text-caption text-ink-subtle">
                    {communities.length === 0
                      ? "No communities exist yet. Your question will be posted globally."
                      : "No communities match your search."}
                  </li>
                )}
              </ul>
            </div>
          ) : null}

          {fieldErrors.communityId?.[0] ? (
            <p id={communityErrorId} className="text-caption text-error">
              {fieldErrors.communityId[0]}
            </p>
          ) : (
            <p className="text-caption text-ink-subtle">
              Community questions also appear in the global Ask &amp; Answer
              feed.
            </p>
          )}
        </div>

        {/* C. Optional tags */}
        <div className="flex flex-col gap-2">
          <label htmlFor={tagsId} className="text-body-sm font-medium text-ink">
            Tags{" "}
            <span className="font-normal text-ink-subtle">(optional)</span>
          </label>

          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={tagsId}
              type="text"
              placeholder={
                tags.length >= QUESTION_MAX_TAGS
                  ? `Maximum of ${QUESTION_MAX_TAGS} tags reached`
                  : "Add a tag and press Enter or comma"
              }
              disabled={tags.length >= QUESTION_MAX_TAGS}
              aria-invalid={displayedTagError ? true : undefined}
              aria-describedby={
                [displayedTagError ? tagsErrorId : undefined, tagsHintId]
                  .filter(Boolean)
                  .join(" ") || undefined
              }
              value={tagInput}
              onChange={(event) => {
                setTagInput(event.target.value);
                if (tagError) setTagError(undefined);
              }}
              onKeyDown={handleTagKeyDown}
              className={cn(
                "min-h-10 flex-1 rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink placeholder:text-ink-subtle/80 transition-colors duration-[var(--duration-fast)] focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-60",
                displayedTagError
                  ? "border-error focus-visible:outline-error"
                  : "border-border hover:border-border-strong",
              )}
            />
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={
                tags.length >= QUESTION_MAX_TAGS || tagInput.trim().length === 0
              }
              onClick={() => addTag(tagInput)}
              className="sm:w-auto"
            >
              Add Tag
            </Button>
          </div>

          {tags.length > 0 ? (
            <ul
              aria-label="Added tags"
              className="flex flex-wrap items-center gap-2 pt-1"
            >
              {tags.map((tag) => (
                <li
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-pill border border-border bg-blush/70 py-1 ps-3 pe-1.5 font-mono text-caption text-primary"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    aria-label={`Remove tag ${tag}`}
                    onClick={() => removeTag(tag)}
                    className="inline-flex size-5 items-center justify-center rounded-pill text-primary/80 transition-colors hover:bg-primary hover:text-on-primary"
                  >
                    <CloseIcon className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {displayedTagError ? (
            <p id={tagsErrorId} className="text-caption text-error">
              {displayedTagError}
            </p>
          ) : (
            <p id={tagsHintId} className="text-caption text-ink-subtle">
              Tags help others discover your question (up to {QUESTION_MAX_TAGS}{" "}
              tags). Press Enter or comma to add.
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-border-subtle pt-5 sm:flex-row sm:items-center sm:justify-end">
          <Link
            href={cancelHref}
            className={buttonVariants({
              variant: "outline",
              size: "md",
              className: "w-full sm:w-auto",
            })}
          >
            Cancel
          </Link>
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={submitting}
            className="w-full sm:w-auto"
          >
            {submitting ? "Posting..." : "Post Question"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
