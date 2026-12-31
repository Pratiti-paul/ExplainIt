"use client";

import Link from "next/link";
import { unstable_rethrow, useRouter } from "next/navigation";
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
  Badge,
  Button,
  Card,
  CheckCircleIcon,
  CloseIcon,
  MessageSquareIcon,
  PlusIcon,
  SearchIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  deleteCommunityAction,
  promoteCommunityMemberAction,
  removeCommunityMemberAction,
  removeQuestionFromCommunityAction,
  restoreQuestionToCommunityAction,
  transferCommunityOwnershipAction,
  updateCommunityDetailsAction,
  updateCommunityGuidelinesAction,
} from "../actions";
import { formatMemberCount } from "../query-helpers";
import type { CommunityFieldErrors } from "../service";
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_MAX_TAGS,
  type CommunityCategory,
  type CommunityManageData,
  type CommunityManageTab,
  type CommunityMemberItem,
  type CommunityModerationQuestionItem,
} from "../types";
import {
  validateCommunityTag,
  validateCreateCommunityForm,
} from "../validation";

const MANAGE_TABS: readonly { id: CommunityManageTab; label: string }[] = [
  { id: "settings", label: "Settings" },
  { id: "guidelines", label: "Guidelines" },
  { id: "members", label: "Members" },
  { id: "moderation", label: "Moderation" },
] as const;

export interface CommunityManageViewProps {
  community: CommunityManageData;
  currentUsername: string;
}

export function CommunityManageView({
  community,
  currentUsername,
}: CommunityManageViewProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<CommunityManageTab>("settings");
  const tabRefs = useRef<
    Partial<Record<CommunityManageTab, HTMLButtonElement | null>>
  >({});

  // Global feedback banner
  const [feedback, setFeedback] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  // Settings form state
  const nameId = useId();
  const descId = useId();
  const catId = useId();
  const tagInputId = useId();
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description);
  const [category, setCategory] = useState<CommunityCategory>(
    community.category,
  );
  const [tags, setTags] = useState<string[]>(community.tags);
  const [tagInput, setTagInput] = useState("");
  const [settingsErrors, setSettingsErrors] = useState<CommunityFieldErrors>({});
  const [savingSettings, setSavingSettings] = useState(false);

  // Guidelines state
  const [guidelines, setGuidelines] = useState<string[]>(community.guidelines);
  const [newGuideline, setNewGuideline] = useState("");
  const [savingGuidelines, setSavingGuidelines] = useState(false);

  // Members state
  const [memberSearch, setMemberSearch] = useState("");
  const [memberPendingId, setMemberPendingId] = useState<string | null>(null);
  const [removeMemberTarget, setRemoveMemberTarget] =
    useState<CommunityMemberItem | null>(null);
  const removeMemberDialogRef = useRef<HTMLDialogElement>(null);

  // Ownership transfer dialog state
  const transferDialogRef = useRef<HTMLDialogElement>(null);
  const transferTitleId = useId();
  const transferSelectId = useId();
  const [transferTargetId, setTransferTargetId] = useState("");
  const [retainOwnership, setRetainOwnership] = useState(false);
  const [transferPending, setTransferPending] = useState(false);

  // Moderation state
  const [moderationPendingId, setModerationPendingId] = useState<string | null>(
    null,
  );
  const [removeQuestionTarget, setRemoveQuestionTarget] =
    useState<CommunityModerationQuestionItem | null>(null);
  const removeQuestionDialogRef = useRef<HTMLDialogElement>(null);

  // Delete community dialog state
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const deleteTitleId = useId();
  const deleteConfirmId = useId();
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletePending, setDeletePending] = useState(false);

  // Sync dialog elements with state
  useEffect(() => {
    const dialog = removeMemberDialogRef.current;
    if (!dialog) return;
    if (removeMemberTarget && !dialog.open) dialog.showModal();
    else if (!removeMemberTarget && dialog.open) dialog.close();
  }, [removeMemberTarget]);

  useEffect(() => {
    const dialog = removeQuestionDialogRef.current;
    if (!dialog) return;
    if (removeQuestionTarget && !dialog.open) dialog.showModal();
    else if (!removeQuestionTarget && dialog.open) dialog.close();
  }, [removeQuestionTarget]);

  const owners = useMemo(
    () => community.members.filter((m) => m.role === "OWNER"),
    [community.members],
  );

  const transferableMembers = useMemo(
    () => community.members.filter((m) => m.username !== currentUsername),
    [community.members, currentUsername],
  );

  const filteredMembers = useMemo(() => {
    const normalized = memberSearch.trim().toLowerCase().replace(/^@/, "");
    if (!normalized) return community.members;
    return community.members.filter((m) =>
      m.username.toLowerCase().includes(normalized),
    );
  }, [community.members, memberSearch]);

  function handleTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number,
  ) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % MANAGE_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + MANAGE_TABS.length) % MANAGE_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = MANAGE_TABS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = MANAGE_TABS[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  }

  function addTagFromInput(raw: string) {
    const check = validateCommunityTag(raw, tags);
    if (!check.valid) {
      setSettingsErrors((prev) => ({ ...prev, tags: [check.error] }));
      return;
    }
    setTags((prev) => [...prev, check.tag]);
    setTagInput("");
    setSettingsErrors((prev) => ({ ...prev, tags: undefined }));
  }

  function handleTagKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (tagInput.trim().length > 0) {
        addTagFromInput(tagInput);
      }
    }
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingSettings) return;
    setFeedback(null);
    setSettingsErrors({});

    let nextTags = [...tags];
    if (tagInput.trim().length > 0) {
      const check = validateCommunityTag(tagInput, nextTags);
      if (!check.valid) {
        setSettingsErrors({ tags: [check.error] });
        return;
      }
      nextTags = [...nextTags, check.tag];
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
      setSettingsErrors({
        name: validation.errors.name ? [validation.errors.name] : undefined,
        description: validation.errors.description
          ? [validation.errors.description]
          : undefined,
        category: validation.errors.category
          ? [validation.errors.category]
          : undefined,
        tags: validation.errors.tags ? [validation.errors.tags] : undefined,
      });
      return;
    }

    setSavingSettings(true);
    try {
      const result = await updateCommunityDetailsAction({
        communityId: community.id,
        ...validation.data,
      });
      if (!result.success) {
        setSettingsErrors(result.fieldErrors ?? {});
        setFeedback({ kind: "error", message: result.message });
        return;
      }

      setFeedback({ kind: "success", message: "Community settings updated." });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to save settings right now.",
      });
    } finally {
      setSavingSettings(false);
    }
  }

  function handleAddGuideline() {
    const trimmed = newGuideline.trim();
    if (!trimmed) return;
    setGuidelines((prev) => [...prev, trimmed]);
    setNewGuideline("");
  }

  async function handleSaveGuidelines() {
    if (savingGuidelines) return;
    setFeedback(null);

    const pending = newGuideline.trim();
    const cleaned = [...guidelines, ...(pending ? [pending] : [])]
      .map((line) => line.trim())
      .filter(Boolean);

    setSavingGuidelines(true);
    try {
      const result = await updateCommunityGuidelinesAction({
        communityId: community.id,
        guidelines: cleaned,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }

      setGuidelines(cleaned);
      setNewGuideline("");
      setFeedback({
        kind: "success",
        message: "Community guidelines saved.",
      });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to save guidelines right now.",
      });
    } finally {
      setSavingGuidelines(false);
    }
  }

  async function handlePromoteMember(member: CommunityMemberItem) {
    if (memberPendingId) return;
    setFeedback(null);
    setMemberPendingId(member.id);
    try {
      const result = await promoteCommunityMemberAction({
        communityId: community.id,
        memberId: member.id,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setFeedback({
        kind: "success",
        message: `@${member.username} is now a community owner.`,
      });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to promote member right now.",
      });
    } finally {
      setMemberPendingId(null);
    }
  }

  async function confirmRemoveMember() {
    if (!removeMemberTarget || memberPendingId) return;
    const target = removeMemberTarget;
    setFeedback(null);
    setMemberPendingId(target.id);
    try {
      const result = await removeCommunityMemberAction({
        communityId: community.id,
        memberId: target.id,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setFeedback({
        kind: "success",
        message: `@${target.username} was removed from the community.`,
      });
      setRemoveMemberTarget(null);
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to remove member right now.",
      });
    } finally {
      setMemberPendingId(null);
    }
  }

  async function handleTransferOwnership(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!transferTargetId || transferPending) return;
    setFeedback(null);
    setTransferPending(true);
    try {
      const result = await transferCommunityOwnershipAction({
        communityId: community.id,
        targetMemberId: transferTargetId,
        retainOwnership,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      transferDialogRef.current?.close();
      setTransferTargetId("");
      setRetainOwnership(false);
      setFeedback({
        kind: "success",
        message: "Ownership updated successfully.",
      });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to transfer ownership right now.",
      });
    } finally {
      setTransferPending(false);
    }
  }

  async function confirmRemoveQuestion() {
    if (!removeQuestionTarget || moderationPendingId) return;
    const target = removeQuestionTarget;
    setFeedback(null);
    setModerationPendingId(target.id);
    try {
      const result = await removeQuestionFromCommunityAction({
        communityId: community.id,
        questionId: target.id,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setRemoveQuestionTarget(null);
      setFeedback({
        kind: "success",
        message:
          "Question removed from this community. It remains preserved globally with all answers and votes.",
      });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to remove question right now.",
      });
    } finally {
      setModerationPendingId(null);
    }
  }

  async function handleRestoreQuestion(
    question: CommunityModerationQuestionItem,
  ) {
    if (moderationPendingId) return;
    setFeedback(null);
    setModerationPendingId(question.id);
    try {
      const result = await restoreQuestionToCommunityAction({
        communityId: community.id,
        questionId: question.id,
      });
      if (!result.success) {
        setFeedback({ kind: "error", message: result.message });
        return;
      }
      setFeedback({
        kind: "success",
        message: "Question restored to this community.",
      });
      router.refresh();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to restore question right now.",
      });
    } finally {
      setModerationPendingId(null);
    }
  }

  async function handleDeleteCommunity() {
    if (deletePending || deleteConfirmText.trim() !== community.name) return;
    setFeedback(null);
    setDeletePending(true);
    try {
      const result = await deleteCommunityAction({
        communityId: community.id,
      });
      setFeedback({ kind: "error", message: result.message });
      deleteDialogRef.current?.close();
    } catch (err) {
      unstable_rethrow(err);
      setFeedback({
        kind: "error",
        message: "Unable to delete this community right now.",
      });
    } finally {
      setDeletePending(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/communities/${community.slug}`}
          className="inline-flex items-center text-body-sm text-ink-muted transition-colors hover:text-primary"
        >
          &larr; Back to {community.name}
        </Link>
        <Badge variant="primary" className="font-mono text-[0.6875rem]">
          Owner Management
        </Badge>
      </div>

      <header className="flex flex-col gap-1.5 border-b border-border-subtle pb-5">
        <h1 className="font-display text-display-lg font-bold text-ink-heading">
          Manage {community.name}
        </h1>
        <p className="text-body text-ink-muted">
          Update community settings, guidelines, membership roles, and
          moderated questions.
        </p>
      </header>

      {feedback ? (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          className={cn(
            "flex items-start justify-between gap-3 rounded-md border px-4 py-3 text-body-sm",
            feedback.kind === "success"
              ? "border-success-border bg-success-soft text-success"
              : "border-error-border bg-error-soft text-error",
          )}
        >
          <span className="flex items-start gap-2">
            {feedback.kind === "success" ? (
              <CheckCircleIcon className="mt-0.5 size-4 shrink-0" />
            ) : (
              <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            aria-label="Dismiss message"
            onClick={() => setFeedback(null)}
            className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm hover:bg-black/5"
          >
            <CloseIcon className="size-3.5" />
          </button>
        </div>
      ) : null}

      {/* Accessible Tabs */}
      <div className="flex flex-col">
        <div
          role="tablist"
          aria-label="Community management sections"
          className="flex gap-1 overflow-x-auto border-b border-border"
        >
          {MANAGE_TABS.map((tab, index) => {
            const isSelected = activeTab === tab.id;
            const count =
              tab.id === "members"
                ? community.memberCount
                : tab.id === "moderation"
                  ? community.removedQuestionsCount
                  : tab.id === "guidelines"
                    ? guidelines.length
                    : null;

            return (
              <button
                key={tab.id}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                id={`manage-tab-${tab.id}`}
                type="button"
                role="tab"
                tabIndex={isSelected ? 0 : -1}
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className={cn(
                  "relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 px-4 py-2.5 text-body-sm font-medium transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  isSelected
                    ? "text-primary after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-primary after:content-['']"
                    : "text-ink-muted hover:text-primary",
                )}
              >
                <span>{tab.label}</span>
                {count !== null ? (
                  <span className="rounded-pill bg-surface-subtle px-2 py-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* 1. Settings tab */}
        <div
          role="tabpanel"
          aria-labelledby="manage-tab-settings"
          hidden={activeTab !== "settings"}
        >
          <div className="grid gap-6 pt-6 lg:grid-cols-3">
            <Card variant="elevated" className="min-w-0 lg:col-span-2">
              <h2 className="font-display text-display-sm font-bold text-ink-heading">
                Community Details
              </h2>
              <form
                onSubmit={handleSaveSettings}
                noValidate
                className="mt-5 flex flex-col gap-5"
              >
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={nameId} className="text-body-sm font-medium text-ink">
                    Community name
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    disabled={savingSettings}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={cn(
                      "min-h-10 w-full rounded-md border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring",
                      settingsErrors.name ? "border-error" : "border-border",
                    )}
                  />
                  {settingsErrors.name?.[0] ? (
                    <p className="text-caption text-error">{settingsErrors.name[0]}</p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={descId} className="text-body-sm font-medium text-ink">
                    Description
                  </label>
                  <textarea
                    id={descId}
                    rows={4}
                    required
                    disabled={savingSettings}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    className={cn(
                      "min-h-24 w-full resize-y rounded-md border bg-surface-elevated px-3.5 py-2.5 text-body-sm leading-relaxed text-ink focus-visible:border-ring",
                      settingsErrors.description ? "border-error" : "border-border",
                    )}
                  />
                  {settingsErrors.description?.[0] ? (
                    <p className="text-caption text-error">
                      {settingsErrors.description[0]}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor={catId} className="text-body-sm font-medium text-ink">
                    Category
                  </label>
                  <select
                    id={catId}
                    disabled={savingSettings}
                    value={category}
                    onChange={(event) =>
                      setCategory(event.target.value as CommunityCategory)
                    }
                    className="min-h-10 w-full rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring"
                  >
                    {COMMUNITY_CATEGORIES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </div>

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
                  <div className="flex gap-2">
                    <input
                      id={tagInputId}
                      type="text"
                      disabled={savingSettings || tags.length >= COMMUNITY_MAX_TAGS}
                      placeholder={
                        tags.length >= COMMUNITY_MAX_TAGS
                          ? "Maximum tags reached"
                          : "Add tag and press Enter"
                      }
                      value={tagInput}
                      onChange={(event) => setTagInput(event.target.value)}
                      onKeyDown={handleTagKeyDown}
                      className="min-h-10 flex-1 rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring disabled:opacity-60"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="md"
                      disabled={
                        savingSettings ||
                        tags.length >= COMMUNITY_MAX_TAGS ||
                        tagInput.trim().length === 0
                      }
                      onClick={() => addTagFromInput(tagInput)}
                      className="cursor-pointer"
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
                            aria-label={`Remove tag ${tag}`}
                            onClick={() =>
                              setTags((prev) => prev.filter((item) => item !== tag))
                            }
                            className="inline-flex size-5 cursor-pointer items-center justify-center rounded-pill text-primary/75 hover:bg-primary/10 hover:text-primary"
                          >
                            <CloseIcon className="size-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                  {settingsErrors.tags?.[0] ? (
                    <p className="text-caption text-error">{settingsErrors.tags[0]}</p>
                  ) : null}
                </div>

                <div className="flex justify-end border-t border-border-subtle pt-4">
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    disabled={savingSettings}
                    className="cursor-pointer"
                  >
                    {savingSettings ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </Card>

            <div className="flex flex-col gap-5">
              <Card variant="subtle">
                <h2 className="font-display text-display-sm font-bold text-ink-heading">
                  Overview
                </h2>
                <dl className="mt-4 flex flex-col gap-3 text-body-sm">
                  <div>
                    <dt className="font-mono text-caption text-ink-subtle">Slug</dt>
                    <dd className="mt-0.5 break-all font-mono text-caption text-ink">
                      /communities/{community.slug}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-caption text-ink-subtle">
                      Members
                    </dt>
                    <dd className="mt-0.5 font-mono font-medium text-ink">
                      {formatMemberCount(community.memberCount)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-caption text-ink-subtle">
                      Created on
                    </dt>
                    <dd className="mt-0.5 font-mono text-ink">
                      <time dateTime={community.createdAtIso}>
                        {community.createdAtLabel}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt className="font-mono text-caption text-ink-subtle">
                      Owners
                    </dt>
                    <dd className="mt-1 flex flex-wrap gap-1.5">
                      {owners.map((owner) => (
                        <span
                          key={owner.id}
                          className="rounded-pill border border-border bg-surface-elevated px-2.5 py-0.5 font-mono text-caption text-primary"
                        >
                          @{owner.username}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>
              </Card>

              <Card
                variant="subtle"
                className="border-error-border bg-error-soft/45"
              >
                <h2 className="font-display text-display-sm font-bold text-error">
                  Danger Zone
                </h2>
                <p className="mt-1.5 text-caption leading-relaxed text-ink-muted">
                  Deleting this community is permanent and removes all
                  memberships. Existing questions, answers, and votes remain
                  preserved globally.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDeleteConfirmText("");
                    deleteDialogRef.current?.showModal();
                  }}
                  className="mt-4 w-full cursor-pointer border-error-border text-error hover:bg-error-soft"
                >
                  Delete Community
                </Button>
              </Card>
            </div>
          </div>
        </div>

        {/* 2. Guidelines tab */}
        <div
          role="tabpanel"
          aria-labelledby="manage-tab-guidelines"
          hidden={activeTab !== "guidelines"}
        >
          <Card variant="elevated" className="mt-6">
            <h2 className="font-display text-display-sm font-bold text-ink-heading">
              Community Guidelines
            </h2>
            <p className="mt-1 text-body-sm text-ink-muted">
              Set clear expectations for discussions. Guidelines appear on the
              community&apos;s About tab.
            </p>

            <div className="mt-5 flex flex-col gap-3">
              {guidelines.length > 0 ? (
                <ul className="flex flex-col gap-2.5">
                  {guidelines.map((line, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <input
                        type="text"
                        aria-label={`Guideline ${index + 1}`}
                        value={line}
                        onChange={(event) => {
                          const next = [...guidelines];
                          next[index] = event.target.value;
                          setGuidelines(next);
                        }}
                        className="min-h-10 flex-1 rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={`Remove guideline ${index + 1}`}
                        onClick={() =>
                          setGuidelines((prev) =>
                            prev.filter((_, i) => i !== index),
                          )
                        }
                        className="min-h-10 cursor-pointer text-ink-subtle hover:text-error"
                      >
                        <CloseIcon className="size-4" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-md border border-border-subtle bg-surface-subtle px-4 py-4 text-body-sm text-ink-subtle">
                  No guidelines added yet. Add your first guideline below.
                </p>
              )}

              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  aria-label="New community guideline"
                  placeholder="e.g. Explain your reasoning and share what you already tried."
                  value={newGuideline}
                  onChange={(event) => setNewGuideline(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      handleAddGuideline();
                    }
                  }}
                  className="min-h-10 flex-1 rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  disabled={!newGuideline.trim()}
                  onClick={handleAddGuideline}
                  className="cursor-pointer"
                >
                  <PlusIcon className="size-4" />
                  Add Guideline
                </Button>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-border-subtle pt-4">
              <Button
                type="button"
                variant="primary"
                size="md"
                disabled={savingGuidelines}
                onClick={handleSaveGuidelines}
                className="cursor-pointer"
              >
                {savingGuidelines ? "Saving..." : "Save Guidelines"}
              </Button>
            </div>
          </Card>
        </div>

        {/* 3. Members tab */}
        <div
          role="tabpanel"
          aria-labelledby="manage-tab-members"
          hidden={activeTab !== "members"}
        >
          <div className="flex flex-col gap-4 pt-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex flex-1 items-center">
                <SearchIcon
                  className="pointer-events-none absolute inset-s-3.5 size-4 text-ink-subtle"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search members by username"
                  placeholder="Search members by @username..."
                  value={memberSearch}
                  onChange={(event) => setMemberSearch(event.target.value)}
                  className="min-h-10 w-full rounded-lg border border-border bg-surface-elevated py-2 ps-10 pe-3 text-body-sm text-ink focus-visible:border-ring"
                />
              </div>

              {transferableMembers.length > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => {
                    setTransferTargetId(transferableMembers[0]?.id ?? "");
                    setRetainOwnership(false);
                    transferDialogRef.current?.showModal();
                  }}
                  className="shrink-0 cursor-pointer"
                >
                  Transfer Ownership
                </Button>
              ) : null}
            </div>

            {filteredMembers.length > 0 ? (
              <div className="flex flex-col gap-3">
                {filteredMembers.map((member) => {
                  const isSelf = member.username === currentUsername;
                  const isOwner = member.role === "OWNER";
                  const busy = memberPendingId === member.id;

                  return (
                    <Card
                      key={member.id}
                      variant="default"
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-body-sm font-medium text-primary">
                            @{member.username}
                          </span>
                          <Badge
                            variant={isOwner ? "primary" : "default"}
                            className="font-mono text-[0.6875rem]"
                          >
                            {isOwner ? "Owner" : "Member"}
                          </Badge>
                          {isSelf ? (
                            <span className="font-mono text-caption text-ink-subtle">
                              (You)
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 font-mono text-caption text-ink-subtle">
                          Joined{" "}
                          <time dateTime={member.joinedAtIso}>
                            {member.joinedAtLabel}
                          </time>
                        </p>
                      </div>

                      {!isOwner ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy}
                            onClick={() => handlePromoteMember(member)}
                            className="cursor-pointer"
                          >
                            {busy ? "Updating..." : "Promote to Owner"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={busy}
                            onClick={() => setRemoveMemberTarget(member)}
                            className="cursor-pointer text-error hover:bg-error-soft hover:text-error"
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <span className="text-caption text-ink-subtle">
                          Protected owner role
                        </span>
                      )}
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card variant="subtle" className="px-6 py-10 text-center">
                <p className="text-body-sm text-ink-muted">
                  No members match your search.
                </p>
              </Card>
            )}
          </div>
        </div>

        {/* 4. Moderation tab */}
        <div
          role="tabpanel"
          aria-labelledby="manage-tab-moderation"
          hidden={activeTab !== "moderation"}
        >
          <div className="flex flex-col gap-8 pt-6">
            {/* Active questions */}
            <section className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-display-sm font-bold text-ink-heading">
                  Active Community Questions
                </h2>
                <span className="font-mono text-caption text-ink-subtle">
                  {community.activeQuestions.length}
                </span>
              </div>
              <p className="text-caption text-ink-subtle">
                Removing a question detaches it from this community and makes it
                global. Its content, answers, and votes are never deleted.
              </p>

              {community.activeQuestions.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {community.activeQuestions.map((question) => (
                    <Card
                      key={question.id}
                      variant="default"
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-caption text-ink-subtle">
                          <span className="font-medium text-primary">
                            @{question.authorUsername}
                          </span>
                          <span>&middot;</span>
                          <time dateTime={question.createdAtIso}>
                            {question.createdAtLabel}
                          </time>
                          <span>&middot;</span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquareIcon className="size-3.5" />
                            {question.answersCount}
                          </span>
                          {question.isSolved ? (
                            <Badge variant="success">Solved</Badge>
                          ) : null}
                        </div>
                        <Link
                          href={`/questions/${question.id}`}
                          className="mt-1.5 line-clamp-2 block font-display text-[1.0625rem] font-bold text-ink-heading hover:text-secondary"
                        >
                          {question.content}
                        </Link>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={moderationPendingId === question.id}
                        onClick={() => setRemoveQuestionTarget(question)}
                        className="shrink-0 cursor-pointer border-error-border text-error hover:bg-error-soft"
                      >
                        Remove from Community
                      </Button>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card variant="subtle" className="px-6 py-8 text-center">
                  <p className="text-body-sm text-ink-muted">
                    No active questions in this community.
                  </p>
                </Card>
              )}
            </section>

            {/* Removed questions */}
            <section className="flex flex-col gap-3 border-t border-border-subtle pt-6">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-display text-display-sm font-bold text-ink-heading">
                  Removed Questions
                </h2>
                <span className="font-mono text-caption text-ink-subtle">
                  {community.removedQuestions.length}
                </span>
              </div>
              <p className="text-caption text-ink-subtle">
                These questions remain visible in the global Ask &amp; Answer
                feed and can be restored to this community.
              </p>

              {community.removedQuestions.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {community.removedQuestions.map((question) => (
                    <Card
                      key={question.id}
                      variant="subtle"
                      className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-caption text-ink-subtle">
                          <span className="font-medium text-primary">
                            @{question.authorUsername}
                          </span>
                          {question.removedAtLabel ? (
                            <>
                              <span>&middot;</span>
                              <span>Removed {question.removedAtLabel}</span>
                            </>
                          ) : null}
                          <span>&middot;</span>
                          <span>{question.answersCount} answers</span>
                          <span>&middot;</span>
                          <span>{question.votesCount} votes</span>
                        </div>
                        <Link
                          href={`/questions/${question.id}`}
                          className="mt-1.5 line-clamp-2 block font-display text-[1.0625rem] font-bold text-ink-heading hover:text-secondary"
                        >
                          {question.content}
                        </Link>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={moderationPendingId === question.id}
                        onClick={() => handleRestoreQuestion(question)}
                        className="shrink-0 cursor-pointer"
                      >
                        {moderationPendingId === question.id
                          ? "Restoring..."
                          : "Restore to Community"}
                      </Button>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card variant="subtle" className="px-6 py-8 text-center">
                  <p className="text-body-sm text-ink-muted">
                    No removed questions.
                  </p>
                </Card>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Confirm Remove Member Dialog */}
      <dialog
        ref={removeMemberDialogRef}
        aria-labelledby="remove-member-title"
        onClose={() => setRemoveMemberTarget(null)}
        className="m-auto w-[min(100%-2rem,28rem)] rounded-card border border-border bg-surface-elevated p-6 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <h1
          id="remove-member-title"
          className="font-display text-display-sm font-bold text-ink-heading"
        >
          Remove Member?
        </h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          Remove{" "}
          <span className="font-mono font-medium text-primary">
            @{removeMemberTarget?.username}
          </span>{" "}
          from {community.name}? Their existing questions and answers will remain
          intact.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            autoFocus
            disabled={Boolean(memberPendingId)}
            onClick={() => setRemoveMemberTarget(null)}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={Boolean(memberPendingId)}
            onClick={confirmRemoveMember}
            className="cursor-pointer bg-error text-on-primary hover:bg-error/90"
          >
            {memberPendingId ? "Removing..." : "Remove Member"}
          </Button>
        </div>
      </dialog>

      {/* Transfer Ownership Dialog */}
      <dialog
        ref={transferDialogRef}
        aria-labelledby={transferTitleId}
        className="m-auto w-[min(100%-2rem,30rem)] rounded-card border border-border bg-surface-elevated p-6 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <h1
          id={transferTitleId}
          className="font-display text-display-sm font-bold text-ink-heading"
        >
          Transfer Ownership
        </h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          Choose an existing community member to receive the Owner role.
        </p>
        <form onSubmit={handleTransferOwnership} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={transferSelectId}
              className="text-body-sm font-medium text-ink"
            >
              New owner
            </label>
            <select
              id={transferSelectId}
              required
              value={transferTargetId}
              onChange={(event) => setTransferTargetId(event.target.value)}
              className="min-h-10 w-full rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-ring"
            >
              {transferableMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  @{member.username} ({member.role})
                </option>
              ))}
            </select>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-body-sm text-ink-muted">
            <input
              type="checkbox"
              checked={retainOwnership}
              onChange={(event) => setRetainOwnership(event.target.checked)}
              className="mt-1 size-4 accent-primary"
            />
            <span>
              Retain my Owner role as a co-owner (otherwise I become a regular
              Member).
            </span>
          </label>

          <div className="mt-2 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={transferPending}
              onClick={() => transferDialogRef.current?.close()}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={transferPending || !transferTargetId}
              className="cursor-pointer"
            >
              {transferPending ? "Transferring..." : "Confirm Transfer"}
            </Button>
          </div>
        </form>
      </dialog>

      {/* Confirm Remove Question Dialog */}
      <dialog
        ref={removeQuestionDialogRef}
        aria-labelledby="remove-question-title"
        onClose={() => setRemoveQuestionTarget(null)}
        className="m-auto w-[min(100%-2rem,30rem)] rounded-card border border-border bg-surface-elevated p-6 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <h1
          id="remove-question-title"
          className="font-display text-display-sm font-bold text-ink-heading"
        >
          Remove Question from Community?
        </h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          This question will disappear from {community.name}&apos;s feed and
          become a global question. Its content, author, answers, accepted
          answer, and votes will be preserved.
        </p>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            autoFocus
            disabled={Boolean(moderationPendingId)}
            onClick={() => setRemoveQuestionTarget(null)}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={Boolean(moderationPendingId)}
            onClick={confirmRemoveQuestion}
            className="cursor-pointer bg-error text-on-primary hover:bg-error/90"
          >
            {moderationPendingId ? "Removing..." : "Remove Question"}
          </Button>
        </div>
      </dialog>

      {/* Confirm Delete Community Dialog */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby={deleteTitleId}
        className="m-auto w-[min(100%-2rem,32rem)] rounded-card border border-error-border bg-surface-elevated p-6 text-ink shadow-popover backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]"
      >
        <h1
          id={deleteTitleId}
          className="font-display text-display-md font-bold text-error"
        >
          Delete {community.name}?
        </h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          This action permanently deletes the community and removes all
          memberships. All existing questions, answers, accepted answers, and
          votes will be preserved as global Ask &amp; Answer posts.
        </p>
        <div className="mt-5 flex flex-col gap-1.5">
          <label
            htmlFor={deleteConfirmId}
            className="text-body-sm font-medium text-ink"
          >
            Type <span className="font-mono text-primary">{community.name}</span>{" "}
            to confirm
          </label>
          <input
            id={deleteConfirmId}
            type="text"
            autoFocus
            value={deleteConfirmText}
            onChange={(event) => setDeleteConfirmText(event.target.value)}
            placeholder={community.name}
            className="min-h-10 w-full rounded-md border border-border bg-surface-elevated px-3.5 py-2 text-body-sm text-ink focus-visible:border-error"
          />
        </div>
        <div className="mt-6 flex justify-end gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={deletePending}
            onClick={() => deleteDialogRef.current?.close()}
            className="cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={
              deletePending || deleteConfirmText.trim() !== community.name
            }
            onClick={handleDeleteCommunity}
            className="cursor-pointer bg-error text-on-primary hover:bg-error/90 disabled:opacity-50"
          >
            {deletePending ? "Deleting..." : "Permanently Delete"}
          </Button>
        </div>
      </dialog>
    </div>
  );
}
