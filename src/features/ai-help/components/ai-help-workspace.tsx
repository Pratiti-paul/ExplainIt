"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { SectionHeading } from "@/components/common";
import {
  ArrowRightIcon,
  Badge,
  Button,
  CloseIcon,
  MenuIcon,
  NavGlyph,
  PlusIcon,
  SendIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  buildPlaceholderAiResponse,
  INITIAL_MOCK_CONVERSATIONS,
  SUGGESTED_PROMPTS,
} from "../data/mock-conversations";
import { deriveConversationTitle } from "../format-message";
import type { AiConversation, AiMessage } from "../types";
import { ConversationSidebar } from "./conversation-sidebar";
import { FormattedMessage } from "./formatted-message";

const RESPONSE_DELAY_MS = 850;

function formatCurrentTime(): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

let idCounter = 0;
function nextLocalId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

export function AiHelpWorkspace() {
  const [conversations, setConversations] = useState<AiConversation[]>(() =>
    INITIAL_MOCK_CONVERSATIONS.map((conv) => ({
      ...conv,
      messages: [...conv.messages],
    })),
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [isResponding, setIsResponding] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const replyTimerRef = useRef<number | null>(null);

  const activeConversation = activeId
    ? conversations.find((conv) => conv.id === activeId) ?? null
    : null;

  useEffect(() => {
    return () => {
      if (replyTimerRef.current !== null) {
        window.clearTimeout(replyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation?.messages.length, isResponding]);

  function openMobileDrawer() {
    const dialog = drawerRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setMobileDrawerOpen(true);
    }
  }

  function closeMobileDrawer() {
    const dialog = drawerRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setMobileDrawerOpen(false);
  }

  function handleNewChat() {
    setActiveId(null);
    setDraft("");
    closeMobileDrawer();
    window.setTimeout(() => composerRef.current?.focus(), 20);
  }

  function handleSelectConversation(id: string) {
    setActiveId(id);
    closeMobileDrawer();
  }

  function handleRenameConversation(id: string, title: string) {
    setConversations((prev) =>
      prev.map((conv) => (conv.id === id ? { ...conv, title } : conv)),
    );
  }

  function handleDeleteConversation(id: string) {
    setConversations((prev) => {
      const next = prev.filter((conv) => conv.id !== id);
      if (activeId === id) {
        setActiveId(next[0]?.id ?? null);
      }
      return next;
    });
  }

  function sendPrompt(rawText: string) {
    const text = rawText.trim();
    if (!text || isResponding) return;

    const timestampLabel = formatCurrentTime();
    const userMessage: AiMessage = {
      id: nextLocalId("usr"),
      role: "user",
      content: text,
      timestampLabel,
    };

    let targetId = activeConversation?.id ?? null;

    if (!targetId) {
      targetId = nextLocalId("conv");
      const newConversation: AiConversation = {
        id: targetId,
        title: deriveConversationTitle(text),
        updatedLabel: "Just now",
        messages: [userMessage],
      };
      setConversations((prev) => [newConversation, ...prev]);
      setActiveId(targetId);
    } else {
      const currentId = targetId;
      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === currentId
            ? {
                ...conv,
                updatedLabel: "Just now",
                messages: [...conv.messages, userMessage],
              }
            : conv,
        ),
      );
    }

    setDraft("");
    setIsResponding(true);

    const capturedId = targetId;
    replyTimerRef.current = window.setTimeout(() => {
      const assistantMessage: AiMessage = {
        id: nextLocalId("ai"),
        role: "assistant",
        content: buildPlaceholderAiResponse(text),
        timestampLabel: formatCurrentTime(),
        isPlaceholder: true,
      };

      setConversations((prev) =>
        prev.map((conv) =>
          conv.id === capturedId
            ? {
                ...conv,
                updatedLabel: "Just now",
                messages: [...conv.messages, assistantMessage],
              }
            : conv,
        ),
      );
      setIsResponding(false);
      replyTimerRef.current = null;
    }, RESPONSE_DELAY_MS);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendPrompt(draft);
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendPrompt(draft);
    }
  }

  const hasMessages = Boolean(
    activeConversation && activeConversation.messages.length > 0,
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Page Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          title="AI Help"
          description="Your personal learning companion."
        />
        <Badge
          variant="outline"
          className="self-start font-mono text-[0.6875rem] sm:self-auto"
        >
          Preview &middot; Mock Responses
        </Badge>
      </div>

      {/* Mobile conversation drawer */}
      <dialog
        ref={drawerRef}
        aria-label="AI Help conversations"
        onClose={() => setMobileDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === drawerRef.current) {
            closeMobileDrawer();
          }
        }}
        className="m-0 h-dvh max-h-none w-80 max-w-[85dvw] border-0 border-e border-border bg-surface-elevated p-0 shadow-popover backdrop:bg-ink/35 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
            <span className="font-display text-display-sm font-bold text-ink-heading">
              Conversations
            </span>
            <button
              type="button"
              aria-label="Close conversations drawer"
              onClick={closeMobileDrawer}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:bg-surface-subtle hover:text-primary"
            >
              <CloseIcon className="size-4" />
            </button>
          </div>
          <ConversationSidebar
            conversations={conversations}
            activeId={activeId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelect={handleSelectConversation}
            onNewChat={handleNewChat}
            onRename={handleRenameConversation}
            onDelete={handleDeleteConversation}
            className="flex-1"
          />
        </div>
      </dialog>

      {/* Main Two-Column Academic Workspace */}
      <div className="flex min-h-[38rem] flex-col overflow-hidden rounded-card border border-border bg-surface-elevated shadow-card lg:h-[calc(100dvh-13.5rem)] lg:flex-row">
        {/* Desktop conversation sidebar */}
        <aside
          aria-label="Conversation history"
          className="hidden w-72 shrink-0 border-e border-border-subtle lg:block"
        >
          <ConversationSidebar
            conversations={conversations}
            activeId={activeId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onSelect={handleSelectConversation}
            onNewChat={handleNewChat}
            onRename={handleRenameConversation}
            onDelete={handleDeleteConversation}
          />
        </aside>

        {/* Central Chat Panel */}
        <section
          aria-label="AI Help conversation workspace"
          className="flex min-w-0 flex-1 flex-col bg-surface-elevated"
        >
          {/* Compact chat toolbar */}
          <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface/65 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Open conversations"
                aria-expanded={mobileDrawerOpen}
                onClick={openMobileDrawer}
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border bg-surface-elevated text-primary hover:bg-surface-subtle lg:hidden"
              >
                <MenuIcon className="size-4" />
              </button>
              <span
                aria-hidden="true"
                className="hidden size-8 shrink-0 items-center justify-center rounded-pill border border-border bg-blush/70 text-primary sm:inline-flex"
              >
                <NavGlyph name="ai-help" className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[1.0625rem] font-bold leading-tight text-ink-heading">
                  {activeConversation ? activeConversation.title : "New Study Session"}
                </p>
                <p className="font-mono text-[0.6875rem] text-ink-subtle">
                  {activeConversation
                    ? `${activeConversation.messages.length} ${
                        activeConversation.messages.length === 1
                          ? "message"
                          : "messages"
                      }`
                    : "Choose a prompt or ask anything below"}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              className="shrink-0 cursor-pointer lg:hidden"
            >
              <PlusIcon className="size-3.5" />
              New Chat
            </Button>
          </div>

          {/* Scrollable Message Thread / Welcome Intro */}
          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
            {!hasMessages ? (
              <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-8 py-4 text-center">
                <div className="flex flex-col items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-14 items-center justify-center rounded-card border border-border bg-blush/70 text-primary shadow-xs"
                  >
                    <NavGlyph name="ai-help" className="size-6" />
                  </span>
                  <h2 className="font-display text-display-md font-bold text-ink-heading">
                    Work through ideas step by step
                  </h2>
                  <p className="max-w-lg text-body-sm leading-relaxed text-ink-muted">
                    Ask ExplainIt&apos;s AI study companion to unpack challenging
                    concepts, trace stubborn bugs, structure derivations, or quiz
                    your understanding—built for clarity rather than shortcuts.
                  </p>
                </div>

                {/* 4 Suggested Prompt Cards */}
                <div className="grid w-full gap-3 text-start sm:grid-cols-2">
                  {SUGGESTED_PROMPTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={isResponding}
                      onClick={() => sendPrompt(item.prompt)}
                      className="group flex cursor-pointer flex-col gap-2 rounded-card border border-border bg-surface p-4 shadow-xs transition-all duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/25 hover:shadow-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="rounded-pill border border-border-subtle bg-blush/65 px-2.5 py-0.5 font-mono text-[0.6875rem] text-primary">
                          {item.tag}
                        </span>
                        <ArrowRightIcon className="size-3.5 text-ink-subtle transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                      <p className="font-display text-[1.0625rem] font-bold leading-snug text-ink-heading group-hover:text-secondary">
                        {item.title}
                      </p>
                      <p className="text-caption leading-relaxed text-ink-muted">
                        {item.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
                {activeConversation?.messages.map((message) => {
                  const isUser = message.role === "user";

                  return (
                    <article
                      key={message.id}
                      className={cn(
                        "flex flex-col gap-2",
                        isUser ? "items-end" : "items-start",
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center gap-2 px-1 font-mono text-[0.6875rem] text-ink-subtle",
                          isUser ? "flex-row-reverse" : "flex-row",
                        )}
                      >
                        <span
                          className={cn(
                            "font-medium",
                            isUser ? "text-secondary" : "text-primary",
                          )}
                        >
                          {isUser ? "You" : "AI Help"}
                        </span>
                        <span aria-hidden="true">&middot;</span>
                        <span>{message.timestampLabel}</span>
                        {!isUser && message.isPlaceholder ? (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span>Preview</span>
                          </>
                        ) : null}
                      </div>

                      <div
                        className={cn(
                          "w-full rounded-card border p-4 sm:p-5",
                          isUser
                            ? "max-w-[85%] border-border-strong/50 bg-blush/55 text-ink shadow-xs"
                            : "border-border bg-surface text-ink shadow-xs",
                        )}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap break-words text-body-sm leading-relaxed text-ink">
                            {message.content}
                          </p>
                        ) : (
                          <FormattedMessage content={message.content} />
                        )}
                      </div>
                    </article>
                  );
                })}

                {isResponding ? (
                  <article
                    role="status"
                    aria-live="polite"
                    className="flex flex-col items-start gap-2"
                  >
                    <div className="flex items-center gap-2 px-1 font-mono text-[0.6875rem] text-ink-subtle">
                      <span className="font-medium text-primary">AI Help</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>Thinking...</span>
                    </div>
                    <div className="flex items-center gap-3 rounded-card border border-border bg-surface px-5 py-4 shadow-xs">
                      <span className="flex items-center gap-1.5" aria-hidden="true">
                        <span className="size-2 animate-pulse rounded-pill bg-primary/70" />
                        <span className="size-2 animate-pulse rounded-pill bg-secondary/70 [animation-delay:150ms]" />
                        <span className="size-2 animate-pulse rounded-pill bg-tertiary/80 [animation-delay:300ms]" />
                      </span>
                      <span className="text-body-sm text-ink-muted">
                        Drafting a structured explanation...
                      </span>
                    </div>
                  </article>
                ) : null}

                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* Multiline Composer */}
          <div className="border-t border-border-subtle bg-surface/75 p-4 sm:px-6">
            <form
              onSubmit={handleSubmit}
              className="mx-auto flex w-full max-w-3xl flex-col gap-2"
            >
              <label htmlFor="ai-help-composer" className="sr-only">
                Message AI Help
              </label>
              <div className="flex items-end gap-2.5 rounded-lg border border-border bg-surface-elevated p-2 shadow-xs transition-colors focus-within:border-ring hover:border-border-strong">
                <textarea
                  ref={composerRef}
                  id="ai-help-composer"
                  rows={2}
                  disabled={isResponding}
                  placeholder="Ask a question, paste a code snippet, or describe what feels confusing..."
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  className="max-h-40 min-h-12 flex-1 resize-y bg-transparent px-2.5 py-2 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/80 focus-visible:outline-none disabled:opacity-60"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  disabled={isResponding || draft.trim().length === 0}
                  aria-label="Send message"
                  className="shrink-0 cursor-pointer"
                >
                  <SendIcon className="size-4" />
                  <span className="hidden sm:inline">
                    {isResponding ? "Thinking..." : "Send"}
                  </span>
                </Button>
              </div>
              <p className="px-1 font-mono text-[0.6875rem] text-ink-subtle">
                Enter to send &middot; Shift + Enter for new line
              </p>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
