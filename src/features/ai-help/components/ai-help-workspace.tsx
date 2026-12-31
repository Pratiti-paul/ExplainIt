"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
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
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PlusIcon,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import {
  appendMessageToConversation,
  deleteConversationAndResolveActive,
  getBrowserStorage,
  removeMessageById,
  renameConversation,
  resolveInitialAiHelpState,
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
  LEARNING_TOPIC_SHORTCUTS,
  type LearningTopicShortcut,
} from "../learning-actions";
import type { AiMessage } from "../types";
import { trimConversationContext } from "../validation";
import { ConversationSidebar } from "./conversation-sidebar";
import { FormattedMessage } from "./formatted-message";
import { ResponseActions } from "./response-actions";

const CHAT_ENDPOINT = "/api/ai-help/chat";
const HISTORY_SIDEBAR_STORAGE_KEY = "explainit:ai-help-history-collapsed";
const HISTORY_SIDEBAR_EVENT = "explainit:ai-help-history-collapsed-change";
let fallbackHistoryCollapsed = false;

function subscribeHistoryCollapsed(callback: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key === HISTORY_SIDEBAR_STORAGE_KEY) {
      callback();
    }
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(HISTORY_SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(HISTORY_SIDEBAR_EVENT, callback);
  };
}

function getHistoryCollapsedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(HISTORY_SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return fallbackHistoryCollapsed;
  }
}

function getHistoryCollapsedServerSnapshot(): boolean {
  return false;
}

function toggleHistoryCollapsed() {
  const next = !getHistoryCollapsedSnapshot();
  fallbackHistoryCollapsed = next;
  try {
    window.localStorage.setItem(HISTORY_SIDEBAR_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Fall back to in-memory preference when storage is unavailable.
  }
  window.dispatchEvent(new Event(HISTORY_SIDEBAR_EVENT));
}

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

function syncChatUrl(chatId: string | null) {
  if (typeof window === "undefined") return;
  const target = chatId
    ? `/ai-help?chat=${encodeURIComponent(chatId)}`
    : "/ai-help";
  if (`${window.location.pathname}${window.location.search}` !== target) {
    window.history.replaceState(null, "", target);
  }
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
    return "AI Help is temporarily rate-limited. Please wait a moment and try again.";
  }
  if (response.status === 503) {
    return "AI Help is temporarily unavailable. Please check the server configuration and try again.";
  }
  return "Unable to generate an AI response right now. Please try again.";
}

export interface AiHelpWorkspaceProps {
  initialChatId?: string | null;
}

export function AiHelpWorkspace({ initialChatId = null }: AiHelpWorkspaceProps) {
  const [chatState, setChatState] = useState<PersistedAiHelpState>(() => ({
    conversations: INITIAL_MOCK_CONVERSATIONS.map((conv) => ({
      ...conv,
      messages: conv.messages.map((msg) => ({ ...msg })),
    })),
    activeId: null,
  }));
  const [hydrated, setHydrated] = useState(false);
  const [prevInitialChatId, setPrevInitialChatId] = useState<string | null>(
    initialChatId,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [selectedTopicId, setSelectedTopicId] = useState<
    LearningTopicShortcut["id"] | null
  >(null);
  const [isResponding, setIsResponding] = useState(false);
  const [hasFirstToken, setHasFirstToken] = useState(false);
  const [streamingMessageId, setStreamingMessageId] = useState<string | null>(
    null,
  );
  const [chatError, setChatError] = useState<{
    conversationId: string;
    message: string;
  } | null>(null);
  const historyCollapsed = useSyncExternalStore(
    subscribeHistoryCollapsed,
    getHistoryCollapsedSnapshot,
    getHistoryCollapsedServerSnapshot,
  );
  const desktopSidebarOpen = !historyCollapsed;
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const drawerRef = useRef<HTMLDialogElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // When the user clicks "AI Help" in the main sidebar while already on /ai-help?chat=...,
  // Next.js re-renders with initialChatId=null -> reset to fresh landing page during render.
  if (hydrated && prevInitialChatId !== initialChatId) {
    setPrevInitialChatId(initialChatId);
    setChatError(null);
    setSelectedTopicId(null);
    setDraft("");
    setChatState((prev) => ({
      ...prev,
      activeId:
        initialChatId && prev.conversations.some((c) => c.id === initialChatId)
          ? initialChatId
          : null,
    }));
  }

  const { conversations, activeId } = chatState;
  const activeConversation = activeId
    ? conversations.find((conv) => conv.id === activeId) ?? null
    : null;
  const selectedTopic = selectedTopicId
    ? LEARNING_TOPIC_SHORTCUTS.find((t) => t.id === selectedTopicId) ?? null
    : null;

  // Hydrate saved conversations safely:
  // - `/ai-help` (no ?chat=) always starts a fresh new-chat landing page.
  // - `/ai-help?chat=<id>` (e.g. page refresh) restores that exact conversation.
  useEffect(() => {
    const restored = resolveInitialAiHelpState(
      getBrowserStorage(),
      initialChatId,
      INITIAL_MOCK_CONVERSATIONS,
    );
    setChatState(restored);
    setHydrated(true);
    // Clean up URL only if the requested chat ID didn't exist in storage.
    if (initialChatId && !restored.activeId) {
      syncChatUrl(null);
    }
    // Run strictly once on initial hydration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Abort any in-flight stream when switching routes via initialChatId prop.
  useEffect(() => {
    if (!hydrated) return;
    abortControllerRef.current?.abort();
  }, [initialChatId, hydrated]);

  // Persist completed conversations to localStorage without deleting existing entries.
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
    if (!activeConversation || activeConversation.messages.length === 0) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeConversation, activeConversation?.messages.length, isResponding]);

  // Auto-size textarea smoothly within a comfortable max height.
  useEffect(() => {
    const el = composerRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [draft, activeConversation?.id]);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">.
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
    abortControllerRef.current?.abort();
    setChatState((prev) => ({
      ...prev,
      activeId: null,
    }));
    syncChatUrl(null);
    setDraft("");
    setSelectedTopicId(null);
    setChatError(null);
    closeMobileDrawer();
    window.setTimeout(() => composerRef.current?.focus(), 20);
  }

  function handleSelectConversation(id: string) {
    abortControllerRef.current?.abort();
    setChatState((prev) => ({
      ...prev,
      activeId: id,
    }));
    syncChatUrl(id);
    setChatError(null);
    closeMobileDrawer();
  }

  function handleRenameConversation(id: string, title: string) {
    setChatState((prev) => ({
      ...prev,
      conversations: renameConversation(prev.conversations, id, title),
    }));
  }

  function handleDeleteConversation(id: string) {
    setChatState((prev) => {
      const next = deleteConversationAndResolveActive(prev, id, () =>
        nextLocalId("conv"),
      );
      if (prev.activeId === id) {
        const nextActive = next.conversations.find((c) => c.id === next.activeId);
        const resolvedId =
          nextActive && nextActive.messages.length > 0 ? nextActive.id : null;
        syncChatUrl(resolvedId);
        return {
          ...next,
          activeId: resolvedId,
        };
      }
      return next;
    });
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
          setStreamingMessageId(assistantMsgId);
          setHasFirstToken(true);

          const assistantMessage: AiMessage = {
            id: assistantMsgId,
            role: "assistant",
            content: accumulated,
            timestampLabel: formatCurrentTime(),
          };
          setChatState((prev) =>
            appendMessageToConversation(
              prev,
              conversationId,
              assistantMessage,
              () => conversationId,
            ).state,
          );
        } else {
          const currentMsgId = assistantMsgId;
          const snapshot = accumulated;
          setChatState((prev) =>
            updateMessageContent(prev, conversationId, currentMsgId, snapshot),
          );
        }
      }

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

    // Persist immediately and attach ?chat=<id> so refreshing restores this exact chat.
    setChatState(nextState);
    writeAiHelpState(getBrowserStorage(), nextState);
    syncChatUrl(targetId);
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
    chatError &&
    activeConversation &&
    chatError.conversationId === activeConversation.id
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
    <div
      className={cn(
        "flex w-full rounded-2xl border border-border-subtle bg-surface-elevated/60 lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-hidden",
        hasMessages
          ? "h-[calc(100dvh-5.75rem)] overflow-hidden sm:h-[calc(100dvh-6.25rem)]"
          : "min-h-[calc(100dvh-5.75rem)] overflow-x-clip sm:min-h-[calc(100dvh-6.25rem)]",
      )}
    >
      {/* Desktop persistent collapsible conversation sidebar */}
      <aside
        id="ai-help-conversation-sidebar"
        aria-label="Conversation history sidebar"
        aria-hidden={!desktopSidebarOpen}
        inert={!desktopSidebarOpen}
        className={cn(
          "hidden h-full min-h-0 shrink-0 flex-col border-e border-border-subtle transition-[width,border-color] duration-[var(--duration-normal)] ease-[var(--ease-editorial)] lg:flex",
          desktopSidebarOpen
            ? "w-64 xl:w-72"
            : "pointer-events-none w-0 overflow-hidden border-e-0 border-transparent",
        )}
      >
        <ConversationSidebar
          conversations={conversations}
          activeId={activeId}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onSelect={handleSelectConversation}
          onRename={handleRenameConversation}
          onDelete={handleDeleteConversation}
          className="w-64 xl:w-72"
        />
      </aside>

      {/* Mobile / tablet collapsible conversation drawer */}
      <dialog
        ref={drawerRef}
        id="ai-help-history-drawer"
        aria-label="Conversation history"
        onClose={() => setMobileDrawerOpen(false)}
        className="m-0 h-dvh max-h-none w-80 max-w-[88dvw] border-0 border-e border-border bg-surface-elevated p-0 text-ink shadow-popover backdrop:bg-ink/30 backdrop:backdrop-blur-[2px]"
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-border-subtle px-4 py-3">
            <div className="flex items-center gap-2">
              <HistoryIcon className="size-4 text-primary" />
              <span className="font-display text-display-sm font-bold text-ink-heading">
                Conversations
              </span>
            </div>
            <button
              type="button"
              aria-label="Close conversation history"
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
            onRename={handleRenameConversation}
            onDelete={handleDeleteConversation}
            className="min-h-0 flex-1"
          />
        </div>
      </dialog>

      {/* Main AI workspace column */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col rounded-2xl bg-surface lg:rounded-none">
        {/* Minimal top workspace bar */}
        <header className="flex min-h-13 shrink-0 items-center justify-between gap-3 rounded-t-2xl border-b border-border-subtle px-3.5 py-2 sm:px-5 lg:rounded-t-none">
          <div className="flex min-w-0 items-center gap-2">
            {/* Mobile drawer toggle */}
            <button
              type="button"
              aria-label="Open conversation history"
              aria-expanded={mobileDrawerOpen}
              aria-controls="ai-help-history-drawer"
              onClick={openMobileDrawer}
              className="inline-flex size-8.5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-subtle bg-surface-elevated text-ink-muted transition-colors hover:border-border hover:bg-blush/35 hover:text-primary lg:hidden"
            >
              <HistoryIcon className="size-4" />
            </button>

            {/* Desktop sidebar toggle */}
            <button
              type="button"
              aria-label={
                desktopSidebarOpen
                  ? "Collapse conversation history"
                  : "Expand conversation history"
              }
              aria-expanded={desktopSidebarOpen}
              aria-controls="ai-help-conversation-sidebar"
              onClick={toggleHistoryCollapsed}
              title={
                desktopSidebarOpen
                  ? "Hide conversation history"
                  : "Show conversation history"
              }
              className="hidden size-8.5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-border-subtle bg-surface-elevated text-ink-muted transition-colors hover:border-border hover:bg-blush/35 hover:text-primary lg:inline-flex"
            >
              {desktopSidebarOpen ? (
                <PanelLeftCloseIcon className="size-4" />
              ) : (
                <PanelLeftOpenIcon className="size-4" />
              )}
            </button>

            <span className="truncate font-display text-[1.125rem] font-bold text-ink-heading">
              {hasMessages && activeConversation
                ? activeConversation.title
                : "AI Help"}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNewChat}
            className="shrink-0 cursor-pointer bg-surface-elevated"
          >
            <PlusIcon className="size-3.5" />
            <span>New Chat</span>
          </Button>
        </header>

        {!hasMessages ? (
          /* Fresh New Chat Landing Page */
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-5 sm:px-6 sm:py-6">
            <div className="mx-auto my-auto flex w-full max-w-[46rem] flex-col items-center">
              <div className="flex flex-col items-center text-center">
                <span
                  aria-hidden="true"
                  className="mb-3 inline-flex size-10 items-center justify-center rounded-pill border border-border bg-blush/55 text-primary"
                >
                  <NavGlyph name="ai-help" className="size-5" />
                </span>
                <h1 className="font-display text-[clamp(1.75rem,1.35rem+1.2vw,2.5rem)] leading-[1.12] font-bold tracking-tight text-ink-heading">
                  What would you like to understand today?
                </h1>
                <p className="mt-2 max-w-lg text-body-sm leading-relaxed text-ink-muted">
                  Your calm learning companion for clear explanations, debugging
                  walkthroughs, step-by-step solutions, and quick quizzes.
                </p>
              </div>

              {/* Large prominent composer right in the center */}
              <form onSubmit={handleSubmit} className="mt-5 w-full">
                <label htmlFor="ai-help-composer" className="sr-only">
                  Message AI Help
                </label>
                <div className="flex flex-col rounded-2xl border border-border bg-surface-elevated p-2.5 shadow-card transition-all duration-[var(--duration-fast)] focus-within:border-border-strong focus-within:shadow-card-hover sm:p-3">
                  <textarea
                    ref={composerRef}
                    id="ai-help-composer"
                    rows={2}
                    disabled={isResponding}
                    placeholder="Ask anything — a tough concept, a bug in your code, or a problem to work through..."
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    className="max-h-[12rem] min-h-14 w-full resize-none bg-transparent px-1.5 py-1 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/75 focus-visible:outline-none disabled:opacity-60 sm:min-h-16 sm:text-body"
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-border-subtle pt-2">
                    <span className="font-mono text-[0.6875rem] text-ink-subtle">
                      Enter to send &middot; Shift + Enter for new line
                    </span>
                    <button
                      type="submit"
                      disabled={!canSend}
                      aria-label="Send message"
                      className="inline-flex size-8.5 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-on-primary transition-colors hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUpIcon className="size-4" />
                    </button>
                  </div>
                </div>
              </form>

              {/* 6 Topic / Category shortcuts */}
              <div className="mt-4 flex w-full flex-col items-center gap-2.5">
                <div
                  role="tablist"
                  aria-label="Choose a learning topic"
                  className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                >
                  {LEARNING_TOPIC_SHORTCUTS.map((topic) => {
                    const active = selectedTopicId === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() =>
                          setSelectedTopicId((current) =>
                            current === topic.id ? null : topic.id,
                          )
                        }
                        className={cn(
                          "cursor-pointer rounded-pill border px-3 py-1 text-caption font-medium transition-colors duration-[var(--duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          active
                            ? "border-primary bg-primary text-on-primary"
                            : "border-border-subtle bg-surface-elevated text-ink-muted hover:border-border hover:bg-blush/35 hover:text-primary",
                        )}
                      >
                        {topic.label}
                      </button>
                    );
                  })}
                </div>

                {/* Contextual prompts for selected topic OR default 4 suggested learning prompts */}
                {selectedTopic ? (
                  <div className="mt-0.5 grid w-full gap-2 sm:grid-cols-2">
                    {selectedTopic.prompts.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        onClick={() => populateComposer(item.prompt)}
                        className="cursor-pointer rounded-xl border border-border-subtle bg-surface-elevated px-4 py-2.5 text-start transition-colors hover:border-border-strong hover:bg-blush/20"
                      >
                        <span className="block font-display text-[1rem] font-bold text-ink-heading">
                          {item.title}
                        </span>
                        <span className="mt-0.5 block font-mono text-[0.6875rem] text-secondary">
                          Draft editable prompt &rarr;
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-0.5 grid w-full gap-2 sm:grid-cols-2">
                    {SUGGESTED_PROMPTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isResponding}
                        onClick={() => populateComposer(item.prompt)}
                        className="group flex cursor-pointer items-center gap-3 rounded-xl border border-border-subtle bg-surface-elevated/85 px-3.5 py-2.5 text-start transition-colors hover:border-border hover:bg-blush/20 disabled:opacity-60"
                      >
                        <span
                          aria-hidden="true"
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-blush/45 text-primary transition-colors group-hover:bg-blush"
                        >
                          <NavGlyph name={item.icon} className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-body-sm font-medium text-ink-heading group-hover:text-secondary">
                            {item.title}
                          </span>
                          <span className="block truncate text-caption text-ink-subtle">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* Active Chat Reading & Composer Workspace */
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-7">
              <div className="mx-auto flex w-full max-w-[46rem] min-w-0 flex-col gap-7">
                {activeConversation?.messages.map((message) => {
                  const isUser = message.role === "user";

                  if (isUser) {
                    return (
                      <article
                        key={message.id}
                        className="flex flex-col items-end gap-1.5"
                      >
                        <span className="px-1 font-mono text-[0.625rem] text-ink-subtle">
                          You &middot; {message.timestampLabel}
                        </span>
                        <div className="max-w-[88%] rounded-2xl rounded-ee-sm border border-border/70 bg-blush/50 px-4 py-3 text-body-sm leading-relaxed text-ink sm:max-w-[78%] sm:px-5">
                          <p className="whitespace-pre-wrap break-words">
                            {message.content}
                          </p>
                        </div>
                      </article>
                    );
                  }

                  return (
                    <article
                      key={message.id}
                      className="flex min-w-0 flex-col gap-2.5 border-b border-border-subtle/80 pb-7 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-blush/65 text-primary"
                        >
                          <NavGlyph name="ai-help" className="size-3.5" />
                        </span>
                        <span className="font-mono text-[0.6875rem] font-medium text-primary">
                          AI Help
                        </span>
                        <span className="font-mono text-[0.625rem] text-ink-subtle">
                          &middot; {message.timestampLabel}
                        </span>
                      </div>

                      <div className="ps-0 sm:ps-8.5">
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
                    className="flex flex-col gap-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        aria-hidden="true"
                        className="inline-flex size-6.5 shrink-0 items-center justify-center rounded-pill bg-blush/65 text-primary"
                      >
                        <NavGlyph name="ai-help" className="size-3.5" />
                      </span>
                      <span className="font-mono text-[0.6875rem] font-medium text-primary">
                        AI Help
                      </span>
                    </div>
                    <div className="flex items-center gap-3 ps-0 sm:ps-8.5">
                      <span
                        className="flex items-center gap-1.5"
                        aria-hidden="true"
                      >
                        <span className="size-1.5 animate-pulse rounded-pill bg-primary/70" />
                        <span className="size-1.5 animate-pulse rounded-pill bg-secondary/70 [animation-delay:150ms]" />
                        <span className="size-1.5 animate-pulse rounded-pill bg-tertiary/80 [animation-delay:300ms]" />
                      </span>
                      <span className="text-body-sm text-ink-muted">
                        Thinking through an explanation...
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

                <div ref={messagesEndRef} className="h-2" />
              </div>
            </div>

            {/* Bottom pinned composer */}
            <div className="shrink-0 border-t border-border-subtle bg-surface px-4 pb-3 pt-2.5 sm:px-6 sm:pb-3.5 sm:pt-3">
              <form
                onSubmit={handleSubmit}
                className="mx-auto flex w-full max-w-[46rem] flex-col gap-1.5"
              >
                <label htmlFor="ai-help-composer" className="sr-only">
                  Reply to AI Help
                </label>
                <div className="flex items-end gap-2 rounded-2xl border border-border bg-surface-elevated p-2 ps-4 shadow-xs transition-colors focus-within:border-border-strong">
                  <textarea
                    ref={composerRef}
                    id="ai-help-composer"
                    rows={1}
                    disabled={isResponding}
                    placeholder="Ask a follow-up question or paste code..."
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    className="max-h-[13.75rem] min-h-9.5 flex-1 resize-none bg-transparent py-1.5 text-body-sm leading-relaxed text-ink placeholder:text-ink-subtle/75 focus-visible:outline-none disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    disabled={!canSend}
                    aria-label="Send message"
                    className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-on-primary transition-colors hover:bg-primary-hover active:bg-primary-active disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ArrowUpIcon className="size-4" />
                  </button>
                </div>
                <p className="text-center font-mono text-[0.625rem] text-ink-subtle">
                  Enter to send &middot; Shift + Enter for new line
                </p>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
