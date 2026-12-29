"use client";

import { useState, type KeyboardEvent } from "react";
import {
  Button,
  CheckIcon,
  CloseIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import type { AiConversation } from "../types";

export interface ConversationSidebarProps {
  conversations: readonly AiConversation[];
  activeId: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  className?: string;
}

export function ConversationSidebar({
  conversations,
  activeId,
  searchQuery,
  onSearchChange,
  onSelect,
  onNewChat,
  onRename,
  onDelete,
  className,
}: ConversationSidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const normalized = searchQuery.trim().toLowerCase();
  const visibleConversations = normalized
    ? conversations.filter(
        (conv) =>
          conv.title.toLowerCase().includes(normalized) ||
          conv.messages.some((msg) =>
            msg.content.toLowerCase().includes(normalized),
          ),
      )
    : conversations;

  function startRename(conv: AiConversation) {
    setPendingDeleteId(null);
    setEditingId(conv.id);
    setEditingValue(conv.title);
  }

  function commitRename(id: string) {
    const trimmed = editingValue.trim();
    if (trimmed.length > 0) {
      onRename(id, trimmed);
    }
    setEditingId(null);
    setEditingValue("");
  }

  function handleRenameKeyDown(
    event: KeyboardEvent<HTMLInputElement>,
    id: string,
  ) {
    if (event.key === "Enter") {
      event.preventDefault();
      commitRename(id);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setEditingId(null);
      setEditingValue("");
    }
  }

  return (
    <div
      className={cn(
        "flex h-full flex-col bg-surface-subtle/55",
        className,
      )}
    >
      <div className="flex flex-col gap-3 border-b border-border-subtle p-4">
        <Button
          type="button"
          variant="primary"
          size="sm"
          onClick={onNewChat}
          className="w-full cursor-pointer justify-center"
        >
          <PlusIcon className="size-4" />
          New Chat
        </Button>

        <div className="relative flex items-center">
          <SearchIcon
            className="pointer-events-none absolute inset-s-3 size-3.5 text-ink-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search conversations"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            className="min-h-9 w-full rounded-md border border-border bg-surface-elevated py-1.5 ps-8 pe-8 text-caption text-ink placeholder:text-ink-subtle/80 focus-visible:border-ring"
          />
          {searchQuery.length > 0 ? (
            <button
              type="button"
              aria-label="Clear conversation search"
              onClick={() => onSearchChange("")}
              className="absolute end-1.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-xs text-ink-subtle hover:bg-surface-subtle hover:text-primary"
            >
              <CloseIcon className="size-3" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
        <p className="px-2 pb-1 font-mono text-[0.6875rem] uppercase tracking-[0.08em] text-ink-subtle">
          Recent Conversations
        </p>

        {visibleConversations.length > 0 ? (
          <ul aria-label="Recent conversations" className="flex flex-col gap-1">
            {visibleConversations.map((conv) => {
              const isActive = conv.id === activeId;
              const isEditing = conv.id === editingId;
              const isConfirmingDelete = conv.id === pendingDeleteId;

              return (
                <li
                  key={conv.id}
                  className={cn(
                    "group rounded-sm border-s-2 transition-colors duration-[var(--duration-fast)]",
                    isActive
                      ? "border-primary bg-blush/75 text-primary"
                      : "border-transparent hover:bg-surface-elevated/90",
                  )}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1.5 px-2 py-2">
                      <input
                        type="text"
                        aria-label="Rename conversation"
                        autoFocus
                        value={editingValue}
                        onChange={(event) => setEditingValue(event.target.value)}
                        onKeyDown={(event) => handleRenameKeyDown(event, conv.id)}
                        className="min-h-8 min-w-0 flex-1 rounded-xs border border-border-strong bg-surface-elevated px-2 py-1 text-caption text-ink focus-visible:border-ring"
                      />
                      <button
                        type="button"
                        aria-label="Save conversation name"
                        onClick={() => commitRename(conv.id)}
                        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xs bg-primary text-on-primary hover:bg-primary-hover"
                      >
                        <CheckIcon className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Cancel rename"
                        onClick={() => {
                          setEditingId(null);
                          setEditingValue("");
                        }}
                        className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xs text-ink-subtle hover:bg-surface-subtle hover:text-primary"
                      >
                        <CloseIcon className="size-3.5" />
                      </button>
                    </div>
                  ) : isConfirmingDelete ? (
                    <div className="flex flex-col gap-2 px-2.5 py-2">
                      <p className="text-caption text-error">
                        Delete this chat?
                      </p>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setPendingDeleteId(null);
                            onDelete(conv.id);
                          }}
                          className="cursor-pointer rounded-xs bg-error px-2.5 py-1 text-[0.6875rem] font-medium text-on-primary hover:bg-error/90"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(null)}
                          className="cursor-pointer rounded-xs border border-border bg-surface-elevated px-2.5 py-1 text-[0.6875rem] text-ink-muted hover:text-primary"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-1 px-2.5 py-2">
                      <button
                        type="button"
                        onClick={() => onSelect(conv.id)}
                        aria-current={isActive ? "true" : undefined}
                        className="min-w-0 flex-1 cursor-pointer text-start"
                      >
                        <p
                          className={cn(
                            "truncate text-body-sm leading-snug",
                            isActive
                              ? "font-medium text-primary"
                              : "text-ink group-hover:text-primary",
                          )}
                        >
                          {conv.title}
                        </p>
                        <p className="mt-0.5 font-mono text-[0.6875rem] text-ink-subtle">
                          {conv.updatedLabel} &middot; {conv.messages.length}{" "}
                          {conv.messages.length === 1 ? "msg" : "msgs"}
                        </p>
                      </button>

                      <div
                        className={cn(
                          "flex shrink-0 items-center gap-0.5 transition-opacity",
                          isActive
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100",
                        )}
                      >
                        <button
                          type="button"
                          aria-label={`Rename ${conv.title}`}
                          title="Rename"
                          onClick={() => startRename(conv)}
                          className="inline-flex size-6 cursor-pointer items-center justify-center rounded-xs text-ink-subtle transition-colors hover:bg-surface-elevated hover:text-primary"
                        >
                          <PencilIcon className="size-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${conv.title}`}
                          title="Delete"
                          onClick={() => {
                            setEditingId(null);
                            setPendingDeleteId(conv.id);
                          }}
                          className="inline-flex size-6 cursor-pointer items-center justify-center rounded-xs text-ink-subtle transition-colors hover:bg-error-soft hover:text-error"
                        >
                          <TrashIcon className="size-3" />
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="px-2 py-6 text-center text-caption text-ink-subtle">
            {normalized
              ? "No matching conversations."
              : "No conversations yet. Start a new chat above."}
          </p>
        )}
      </div>

      <div className="border-t border-border-subtle px-4 py-3">
        <p className="font-mono text-[0.6875rem] leading-relaxed text-ink-subtle">
          Phase 6A preview &middot; Local state only (no database persistence
          yet).
        </p>
      </div>
    </div>
  );
}
