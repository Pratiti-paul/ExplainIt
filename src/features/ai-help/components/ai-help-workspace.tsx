"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircleIcon,
  ArrowUpIcon,
  Button,
  CloseIcon,
  HistoryIcon,
  NavGlyph,
  PlusIcon,
} from "@/components/ui";
import {
  appendMessageToConversation,
  createOrReuseEmptyConversation,
  deleteConversationAndResolveActive,
  getBrowserStorage,
  readAiHelpState,
  removeMessageById,
  renameConversation,
  updateMessageContent,
  writeAiHelpState,
  type PersistedAiHelpState,
} from "../conversation-storage";
import {
  INITIAL_MOCK_CONVERSATIONS,
  SUGGESTED_PROMPTS,
} from "../data/mock-conversations";
import {
  findFirstPlaceholderRange,
  formatPromptForComposer,
} from "../learning-actions";
import type { AiMessage } from "../types";
import { trimConversationContext } from "../validation";
import { ConversationSidebar } from "./conversation-sidebar";
import { FormattedMessage } from "./formatted-message";
import { ResponseActions } from "./response-actions";

const CHAT_ENDPOINT = "/api/ai-help/chat";

function formatCurrentTime(): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());
}

let idCounter = 0;
function nextLocalId(prefix: string): string {
  idCounter += 1;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${idCounter}`;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json();
    if (
      data &&
      typeof data === "object" &&
      "error" in data &&
      typeof data.error === "string" &&
      data.error.trim().length > 0
    ) {
      return data.error;
    }
  } catch {
    // Non-JSON error body; fall through to status-based fallback.
  }

  if (response.status === 401) {
    return "Your session has expired. Please log in again to continue.";
  }
  if (response.status === 429) {
    return "You've reached the temporary AI Help limit. Please wait a moment and try again.";
  }
  if (response.status === 503) {
    return "AI Help is temporarily unavailable. Please check the server configuration and try again.";
  }
  return "Unable to generate an AI response right now. Please try again.";
}

export function AiHelpWorkspace() {
  const [chatState, setChatState] = useState<PersistedAiHelpState>(() => ({
    conversations: INITIAL_MOCK_CONVERSATIONS.map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({ ...msg })),
    })),
    activeId: null,
  }));
  const [hydrated, setHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [isResponding, setIsResponding] = useState(false);
  const [hasFirstToken, setHasFirstToken] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [chatError, setChatError] = useState<{
    conversationId: string;
    message: string;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingMsgIdRef = useRef<string | null>(null);

  const { conversations, activeId } = chatState;
  const activeConversation = activeId
    ? conversations.find((conv) => conv.id === activeId) ?? null
    : null;

  // Restore saved conversations & active ID client-side after hydration.
  useEffect(() => {
    const restored = readAiHelpState(
      getBrowserStorage(),
      INITIAL_MOCK_CONVERSATIONS,
    );
    setChatState(restored);
    setHydrated(true);
  }, []);

  // Persist completed state safely (skip mid-token transient writes when possible;
  // final complete message always triggers this effect once streaming completes).
  useEffect(() => {
    if (!hydrated || isResponding) return;
    writeAiHelpState(getBrowserStorage(), chatState);
  }, [chatState, hydrated, isResponding]);

  // Abort in-flight stream on unmount cleanly.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!activeConversation) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation, activeConversation?.messages.length, isResponding]);

  // Auto-size textarea smoothly within a comfortable max height
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [draft]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = drawerRef.current;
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

  function openHistoryDrawer() {
    const dialog = drawerRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      setDrawerOpen(true);
    }
  }

  function closeHistoryDrawer() {
    const dialog = drawerRef.current;
    if (dialog && dialog.open) {
      dialog.close();
    }
    setDrawerOpen(false);
  }

  function handleNewChat() {
    setChatState((prev) =>
      createOrReuseEmptyConversation(prev, () => nextLocalId("conv")),
    );
    setDraft("");
    setChatError(null);
    closeHistoryDrawer();
    window.setTimeout(() => composerRef.current?.focus(), 20);
  }

  function handleSelectConversation(id: string) {
    setChatState((prev) => ({
      ...prev,
      activeId: id,
    }));
    closeHistoryDrawer();
  }

  function handleRenameConversation(id: string, title: string) {
    setChatState((prev) => ({
      ...prev,
      conversations: renameConversation(prev.conversations, id, title),
    }));
  }

  function handleDeleteConversation(id: string) {
    setChatState((prev) =>
      deleteConversationAndResolveActive(prev, id, () => nextLocalId("conv")),
    );
    if (chatError?.conversationId === id) {
      setChatError(null);
    }
  }

  async function requestAiCompletion(
    conversationId: string,
    contextMessages: readonly AiMessage[],
  ) {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setChatError(null);
    setIsResponding(true);
    setHasFirstToken(false);
    setStreamingMessageId(null);
    streamingMsgIdRef.current = null;

    const payloadMessages = trimConversationContext(
      contextMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      })),
    );

    let assistantMsgId: string | null = null;
    let accumulated = "";

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: payloadMessages }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const message = await readErrorMessage(response);
        setChatError({ conversationId, message });
        return;
      }

      if (!response.body) {
        setChatError({
          conversationId,
          message:
            "The AI assistant returned an empty stream. Please try again.",
        });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunkText = decoder.decode(value, { stream: true });
        if (!chunkText) continue;

        accumulated += chunkText;

        if (!assistantMsgId) {
          assistantMsgId = nextLocalId("ai");
          streamingMsgIdRef.current = assistantMsgId;
          setStreamingMessageId(assistantMsgId);
          setHasFirstToken(true);

          const assistantMessage: AiMessage = {
            id: assistantMsgId,
            role: "assistant",
            content: accumulated,
            timestampLabel: formatCurrentTime(),
          };
          const createdId = assistantMsgId;
          setChatState((prev) =>
            appendMessageToConversation(
              prev,
              conversationId,
              assistantMessage,
              () => conversationId,
            ).state,
          );
          streamingMsgIdRef.current = createdId;
        } else {
          const currentMsgId = assistantMsgId;
          const snapshot = accumulated;
          setChatState((prev) =>
            updateMessageContent(prev, conversationId, currentMsgId, snapshot),
          );
        }
      }

      // Flush remaining buffered multi-byte UTF-8 characters.
      const trailing = decoder.decode();
      if (trailing && assistantMsgId) {
        accumulated += trailing;
        const currentMsgId = assistantMsgId;
        const snapshot = accumulated;
        setChatState((prev) =>
          updateMessageContent(prev, conversationId, currentMsgId, snapshot),
        );
      }

      if (!accumulated.trim()) {
        if (assistantMsgId) {
          const removeId = assistantMsgId;
          setChatState((prev) =>
            removeMessageById(prev, conversationId, removeId),
          );
        }
        setChatError({
          conversationId,
          message:
            "The AI assistant returned an empty response. Please try again.",
        });
      }
    } catch (error) {
      // Remove partial/incomplete message so failed attempts are never saved as complete.
      if (assistantMsgId) {
        const removeId = assistantMsgId;
        setChatState((prev) =>
          removeMessageById(prev, conversationId, removeId),
        );
      }

      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setChatError({
        conversationId,
        message:
          "Connection to the AI assistant was interrupted. Please try again.",
      });
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      streamingMsgIdRef.current = null;
      setStreamingMessageId(null);
      setHasFirstToken(false);
      setIsResponding(false);
    }
  }

  function populateComposer(templatePrompt: string) {
    if (isResponding) return;
    const formatted = formatPromptForComposer(templatePrompt);
    setDraft(formatted);

    window.setTimeout(() => {
      const el = composerRef.current;
      if (!el) return;
      el.focus();
      const range = findFirstPlaceholderRange(formatted);
      if (range) {
        el.setSelectionRange(range.start, range.end);
      } else {
        el.setSelectionRange(formatted.length, formatted.length);
      }
    }, 0);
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

    const targetId = activeConversation?.id ?? nextLocalId("conv");
    const nextState = appendMessageToConversation(
      chatState,
      targetId,
      userMessage,
      () => targetId,
    ).state;

    // Persist the user message immediately before contacting the API.
    setChatState(nextState);
    writeAiHelpState(getBrowserStorage(), nextState);
    setDraft("");

    const updatedConversation = nextState.conversations.find(
      (conv) => conv.id === targetId,
    );
    if (updatedConversation) {
      void requestAiCompletion(targetId, updatedConversation.messages);
    }
  }

  function handleRetry() {
    if (isResponding || !activeConversation) return;
    if (activeConversation.messages.length === 0) return;

    const lastMessage =
      activeConversation.messages[activeConversation.messages.length - 1];
    if (lastMessage.role !== "user") return;

    // Retries strictly with the existing user message — never duplicates it.
    void requestAiCompletion(activeConversation.id, activeConversation.messages);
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
  const canSend = !isResponding && draft.trim().length > 0;
  const activeError =
    chatError && activeConversation && chatError.conversationId === activeConversation.id
      ? chatError.message
      : null;
  const canRetry = Boolean(
    activeError &&
      !isResponding &&
      activeConversation &&
      activeConversation.messages[activeConversation.messages.length - 1]
        ?.role === "user",
  );

  return (
    <div className="flex min-h-[calc(100dvh-7.5rem)] w-full flex-col lg:min-h-[calc(100dvh-8.5rem)]">
      {/* Collapsible slide-over conversation history drawer (all viewports) */}
      <dialog
        ref={drawerRef}
        id="ai-help-history-drawer"
        aria-label="Conversation history"
        onClose={() => setDrawerOpen(false)}
        className="m-0 ms-auto h-dvh max-h-none w-80 max-w-[90dvw] border-0 border-s border-border bg-surface-elevated p-0 text-ink shadow-popover backdrop:bg-ink/30 backdrop:backdrop-blur-[2px] sm:w-96"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5">
            <div className="flex items-center gap-2">
              <HistoryIcon className="size-4 text-primary" />
              <span className="font-display text-display-sm font-bold text-ink-heading">
                History
              </span>
            </div>
            <button
              type="button"
              aria-label="Close conversation history"
              onClick={closeHistoryDrawer}
              className="inline-flex size-8 cursor-pointer items-center justify-center rounded-sm text-ink-muted transition-colors hover:bg-surface-subtle hover:text-primary"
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

      {/* Minimal top chat toolbar */}
      <header className="flex items-center justify-between gap-3 border-b border-border-subtle pb-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            aria-label="Open conversation history"
            aria-expanded={drawerOpen}
            aria-controls="ai-help-history-drawer"
            onClick={openHistoryDrawer}
            title="Conversation history"
            className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm border border-border bg-surface-elevated text-ink-muted transition-colors duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/40 hover:text-primary"
          >
            <HistoryIcon className="size-4" />
          </button>

          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate font-display text-display-sm font-bold text-ink-heading">
              {activeConversation ? activeConversation.title : "AI Help"}
            </span>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleNewChat}
          className="shrink-0 cursor-pointer"
        >
          <PlusIcon className="size-3.5" />
          <span>New Chat</span>
        </Button>
      </header>

      {/* Main spacious content column */}
      <div className="flex flex-1 flex-col">
        {!hasMessages ? (
          /* Centered welcome experience */
          <div className="mx-auto flex w-full max-w-[850px] flex-1 flex-col items-center justify-center px-1 py-10 sm:py-14">
            <div className="flex flex-col items-center text-center">
              <span
                aria-hidden="true"
                className="mb-5 inline-flex size-12 items-center justify-center rounded-pill border border-border bg-blush/65 text-primary"
              >
                <NavGlyph name="ai-help" className="size-5" />
              </span>

              <h1 className="font-display text-display-lg font-bold tracking-tight text-ink-heading">
                What would you like to learn today?
              </h1>
              <p className="mt-3 max-w-xl text-body text-ink-muted">
                Ask questions, explore concepts, debug code, or challenge your
                understanding.
              </p>
            </div>

            {/* 4 distinguishable editorial learning action cards */}
            <div className="mt-10 grid w-full max-w-2xl gap-3 sm:grid-cols-2">
              {SUGGESTED_PROMPTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isResponding}
                  onClick={() => populateComposer(item.prompt)}
                  className="group flex cursor-pointer items-start gap-3.5 rounded-xl border border-border bg-surface-elevated p-4 text-start transition-all duration-[var(--duration-fast)] hover:border-border-strong hover:bg-blush/20 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-blush/55 text-primary transition-colors group-hover:bg-blush"
                  >
                    <NavGlyph name={item.icon} className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-mono text-[0.6875rem] uppercase tracking-[0.06em] text-secondary">
                      {item.categoryLabel}
                    </span>
                    <span className="mt-0.5 block font-display text-[1.0625rem] font-bold leading-snug text-ink-heading group-hover:text-secondary">
                      {item.title}
                    </span>
                    <span className="mt-0.5 block text-caption leading-relaxed text-ink-muted">
                      {item.description}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-4 text-center font-mono text-[0.6875rem] text-ink-subtle">
              Select an action to draft a prompt — edit it freely before sending.
            </p>
          </div>
        ) : (
          /* Centered conversation reading column (~850px max width) */
          <div className="mx-auto flex w-full max-w-[850px] flex-1 flex-col gap-7 px-1 pb-10 pt-8">
            {activeConversation?.messages.map((message) => {
              const isUser = message.role === "user";

              if (isUser) {
                return (
                  <article
                    key={message.id}
                    className="flex flex-col items-end gap-1.5"
                  >
                    <div className="flex items-center gap-2 px-1 font-mono text-[0.6875rem] text-ink-subtle">
                      <span>{message.timestampLabel}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span className="font-medium text-secondary">You</span>
                    </div>
                    <div className="max-w-[85%] rounded-2xl rounded-ee-sm border border-border-strong/35 bg-blush/55 px-4 py-3 text-body-sm leading-relaxed text-ink sm:max-w-[78%] sm:px-5 sm:py-3.5">
                      <p className="whitespace-pre-wrap break-words">
                        {message.content}
                      </p>
                    </div>
                  </article>
                );
              }

              /* AI response styled as an open editorial explanation (not a bubble) */
              return (
                <article
                  key={message.id}
                  className="flex flex-col gap-3 border-b border-border-subtle pb-7 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-pill bg-blush/70 text-primary"
                    >
                      <NavGlyph name="ai-help" className="size-3.5" />
                    </span>
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[0.6875rem] text-ink-subtle">
                      <span className="font-medium text-primary">AI Help</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{message.timestampLabel}</span>
                      {message.isPlaceholder ? (
                        <>
                          <span aria-hidden="true">&middot;</span>
                          <span>Sample</span>
                        </>
                      ) : null}
                    </div>
                  </div>

                  <div className="ps-0 sm:ps-9">
                    <FormattedMessage content={message.content} />
                  </div>

                  {!(isResponding && streamingMessageId === message.id) ? (
                    <ResponseActions
                      content={message.content}
                      disabled={isResponding}
                      onFollowUp={sendPrompt}
                    />
                  ) : null}
                </article>
              );
            })}

            {isResponding && !hasFirstToken ? (
              <article
                role="status"
                aria-live="polite"
                className="flex flex-col gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-7 shrink-0 items-center justify-center rounded-pill bg-blush/70 text-primary"
                  >
                    <NavGlyph name="ai-help" className="size-3.5" />
                  </span>
                  <span className="font-mono text-[0.6875rem] font-medium text-primary">
                    AI Help
                  </span>
                </div>
                <div className="flex items-center gap-3 ps-0 sm:ps-9">
                  <span
                    className="flex items-center gap-1.5"
                    aria-hidden="true"
                  >
                    <span className="size-1.5 animate-pulse rounded-pill bg-primary/70" />
                    <span className="size-1.5 animate-pulse rounded-pill bg-secondary/70 [animation-delay:150ms]" />
                    <span className="size-1.5 animate-pulse rounded-pill bg-tertiary/80 [animation-delay:300ms]" />
                  </span>
                  <span className="text-body-sm text-ink-muted">
                    Drafting an explanation...
                  </span>
                </div>
              </article>
            ) : null}

            {activeError ? (
              <div
                role="alert"
                className="flex flex-col gap-3 rounded-xl border border-error-border bg-error-soft px-4 py-3.5 text-body-sm text-error sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                  <p className="leading-snug">{activeError}</p>
                </div>
                {canRetry ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRetry}
                    className="shrink-0 cursor-pointer border-error-border bg-surface-elevated text-error hover:bg-surface"
                  >
                    Retry
                  </Button>
                ) : null}
              </div>
            ) : null}

            <div ref={messagesEndRef} className="h-4" />
          </div>
        )}
      </div>

      {/* Floating centered message composer */}
      <div className="sticky bottom-0 z-10 mt-auto w-full bg-gradient-to-t from-surface via-surface/95 to-transparent pb-1 pt-4">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex w-full max-w-[850px] flex-col gap-2"
        >
          <label htmlFor="ai-help-composer" className="sr-only">
            Message AI Help
          </label>
          <div className="flex items-end gap-2 rounded-2xl border border-border bg-surface-elevated p-2 ps-4 shadow-card transition-all duration-[var(--duration-fast)] focus-within:border-border-strong focus-within:shadow-card-hover hover:border-border-strong/80">
            <textarea
              ref={composerRef}
              id="ai-help-composer"
              rows={1}
              disabled={isResponding}
              placeholder="Ask a question, paste code, or describe what you're learning..."
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              className="max-h-[13.75rem] min-h-10 flex-1 resize-none bg-transparent py-2 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/80 focus-visible:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              title={isResponding ? "Generating response..." : "Send message"}
              className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-on-primary shadow-xs transition-colors duration-[var(--duration-fast)] hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowUpIcon className="size-4" />
            </button>
          </div>
          <p className="text-center font-mono text-[0.6875rem] text-ink-subtle">
            Enter to send &middot; Shift + Enter for new line
          </p>
        </form>
      </div>
    </div>
  );
}
