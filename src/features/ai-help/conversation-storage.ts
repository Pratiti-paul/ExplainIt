import { deriveConversationTitle } from "./format-message.ts";
import type { AiConversation, AiMessage } from "./types.ts";

export const AI_HELP_STORAGE_KEYS = {
  conversations: "explainit:ai-help:conversations:v1",
  activeId: "explainit:ai-help:active-id:v1",
} as const;

export const DEFAULT_CONVERSATION_TITLE = "New Chat";

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem?: (key: string) => void;
}

export interface PersistedAiHelpState {
  conversations: AiConversation[];
  activeId: string | null;
}

export function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidMessage(value: unknown): value is AiMessage {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    candidate.id.length > 0 &&
    (candidate.role === "user" || candidate.role === "assistant") &&
    typeof candidate.content === "string" &&
    typeof candidate.timestampLabel === "string" &&
    (candidate.isPlaceholder === undefined ||
      typeof candidate.isPlaceholder === "boolean")
  );
}

function isValidConversation(value: unknown): value is AiConversation {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.id !== "string" ||
    candidate.id.length === 0 ||
    typeof candidate.title !== "string" ||
    typeof candidate.updatedLabel !== "string" ||
    !Array.isArray(candidate.messages)
  ) {
    return false;
  }
  if (
    candidate.isTitleCustom !== undefined &&
    typeof candidate.isTitleCustom !== "boolean"
  ) {
    return false;
  }
  return candidate.messages.every(isValidMessage);
}

function cloneConversations(
  items: readonly AiConversation[],
): AiConversation[] {
  return items.map((conv) => ({
    ...conv,
    messages: conv.messages.map((msg) => ({ ...msg })),
  }));
}

function deduplicateConversationsById(
  items: AiConversation[],
): AiConversation[] {
  const seen = new Set<string>();
  const unique: AiConversation[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    unique.push(item);
  }
  return unique;
}

/**
 * Safely reads persisted AI Help conversations and active conversation ID.
 * Falls back cleanly on missing, restricted, or corrupted localStorage data.
 */
export function readAiHelpState(
  storage: StorageLike | null,
  fallbackConversations: readonly AiConversation[],
): PersistedAiHelpState {
  if (!storage) {
    return {
      conversations: cloneConversations(fallbackConversations),
      activeId: null,
    };
  }

  let rawConversations: string | null = null;
  let rawActiveId: string | null = null;
  try {
    rawConversations = storage.getItem(AI_HELP_STORAGE_KEYS.conversations);
    rawActiveId = storage.getItem(AI_HELP_STORAGE_KEYS.activeId);
  } catch {
    return {
      conversations: cloneConversations(fallbackConversations),
      activeId: null,
    };
  }

  if (rawConversations === null) {
    return {
      conversations: cloneConversations(fallbackConversations),
      activeId: null,
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawConversations);
    if (!Array.isArray(parsed)) {
      return {
        conversations: cloneConversations(fallbackConversations),
        activeId: null,
      };
    }

    const valid = deduplicateConversationsById(
      parsed.filter(isValidConversation).map((conv) => ({
        ...conv,
        messages: conv.messages.map((msg) => ({ ...msg })),
      })),
    );

    if (parsed.length > 0 && valid.length === 0) {
      // Stored array was completely corrupted; recover cleanly.
      return {
        conversations: cloneConversations(fallbackConversations),
        activeId: null,
      };
    }

    const activeId =
      rawActiveId && valid.some((conv) => conv.id === rawActiveId)
        ? rawActiveId
        : null;

    return {
      conversations: valid,
      activeId,
    };
  } catch {
    return {
      conversations: cloneConversations(fallbackConversations),
      activeId: null,
    };
  }
}

/**
 * Safely writes conversations and active conversation ID to localStorage.
 */
export function writeAiHelpState(
  storage: StorageLike | null,
  state: PersistedAiHelpState,
): void {
  if (!storage) return;
  try {
    storage.setItem(
      AI_HELP_STORAGE_KEYS.conversations,
      JSON.stringify(state.conversations),
    );
    if (state.activeId) {
      storage.setItem(AI_HELP_STORAGE_KEYS.activeId, state.activeId);
    } else if (storage.removeItem) {
      storage.removeItem(AI_HELP_STORAGE_KEYS.activeId);
    } else {
      storage.setItem(AI_HELP_STORAGE_KEYS.activeId, "");
    }
  } catch {
    // Ignore storage quota or restricted context errors safely.
  }
}

/**
 * Creates a fresh empty conversation and makes it active.
 * Reuses an already-active empty conversation so repeated New Chat clicks
 * never create duplicate empty entries.
 */
export function createOrReuseEmptyConversation(
  state: PersistedAiHelpState,
  generateId: () => string,
): PersistedAiHelpState {
  const active = state.activeId
    ? state.conversations.find((conv) => conv.id === state.activeId) ?? null
    : null;

  if (active && active.messages.length === 0) {
    return state;
  }

  const existingEmpty = state.conversations.find(
    (conv) => conv.messages.length === 0,
  );
  if (existingEmpty) {
    return {
      conversations: state.conversations,
      activeId: existingEmpty.id,
    };
  }

  const fresh: AiConversation = {
    id: generateId(),
    title: DEFAULT_CONVERSATION_TITLE,
    updatedLabel: "Just now",
    messages: [],
    isTitleCustom: false,
  };

  return {
    conversations: [fresh, ...state.conversations],
    activeId: fresh.id,
  };
}

/**
 * Appends a message to a conversation, preventing duplicate message IDs
 * and auto-generating the title from the first user message unless renamed.
 */
export function appendMessageToConversation(
  state: PersistedAiHelpState,
  targetConversationId: string | null,
  message: AiMessage,
  generateConversationId: () => string,
): { state: PersistedAiHelpState; conversationId: string } {
  const targetExists =
    targetConversationId !== null &&
    state.conversations.some((conv) => conv.id === targetConversationId);

  if (!targetExists) {
    const newId = targetConversationId ?? generateConversationId();
    const title =
      message.role === "user"
        ? deriveConversationTitle(message.content)
        : DEFAULT_CONVERSATION_TITLE;
    const newConversation: AiConversation = {
      id: newId,
      title,
      updatedLabel: "Just now",
      messages: [message],
      isTitleCustom: false,
    };

    return {
      conversationId: newId,
      state: {
        conversations: [newConversation, ...state.conversations],
        activeId: newId,
      },
    };
  }

  const nextConversations = state.conversations.map((conv) => {
    if (conv.id !== targetConversationId) return conv;

    // Prevent duplicate message insertion by ID.
    if (conv.messages.some((existing) => existing.id === message.id)) {
      return conv;
    }

    const shouldAutoTitle =
      conv.messages.length === 0 &&
      message.role === "user" &&
      !conv.isTitleCustom;

    return {
      ...conv,
      title: shouldAutoTitle
        ? deriveConversationTitle(message.content)
        : conv.title,
      updatedLabel: "Just now",
      messages: [...conv.messages, message],
    };
  });

  return {
    conversationId: targetConversationId,
    state: {
      conversations: nextConversations,
      activeId: state.activeId,
    },
  };
}

export function renameConversation(
  conversations: readonly AiConversation[],
  id: string,
  newTitle: string,
): AiConversation[] {
  const trimmed = newTitle.trim();
  if (!trimmed) return [...conversations];
  return conversations.map((conv) =>
    conv.id === id ? { ...conv, title: trimmed, isTitleCustom: true } : conv,
  );
}

/**
 * Deletes only the specified conversation. If the deleted conversation was
 * active, selects another available conversation or creates a fresh empty one.
 */
export function deleteConversationAndResolveActive(
  state: PersistedAiHelpState,
  idToDelete: string,
  generateId: () => string,
): PersistedAiHelpState {
  const remaining = state.conversations.filter((conv) => conv.id !== idToDelete);

  if (state.activeId !== idToDelete) {
    return {
      conversations: remaining,
      activeId: state.activeId,
    };
  }

  if (remaining.length > 0) {
    return {
      conversations: remaining,
      activeId: remaining[0].id,
    };
  }

  const fresh: AiConversation = {
    id: generateId(),
    title: DEFAULT_CONVERSATION_TITLE,
    updatedLabel: "Just now",
    messages: [],
    isTitleCustom: false,
  };

  return {
    conversations: [fresh],
    activeId: fresh.id,
  };
}

/**
 * Updates the text content of an existing message (used while streaming tokens).
 */
export function updateMessageContent(
  state: PersistedAiHelpState,
  conversationId: string,
  messageId: string,
  content: string,
): PersistedAiHelpState {
  return {
    ...state,
    conversations: state.conversations.map((conv) => {
      if (conv.id !== conversationId) return conv;
      return {
        ...conv,
        updatedLabel: "Just now",
        messages: conv.messages.map((msg) =>
          msg.id === messageId ? { ...msg, content } : msg,
        ),
      };
    }),
  };
}

/**
 * Removes an incomplete or failed assistant message without touching user messages.
 */
export function removeMessageById(
  state: PersistedAiHelpState,
  conversationId: string,
  messageId: string,
): PersistedAiHelpState {
  return {
    ...state,
    conversations: state.conversations.map((conv) => {
      if (conv.id !== conversationId) return conv;
      return {
        ...conv,
        messages: conv.messages.filter((msg) => msg.id !== messageId),
      };
    }),
  };
}

/**
 * Resolves initial AI Help state on route load:
 * - Visiting `/ai-help` directly (no `?chat=` param) ALWAYS starts a fresh
 *   new-chat landing page (`activeId: null`) while preserving all saved chats.
 * - Visiting/refreshing `/ai-help?chat=<id>` restores that exact conversation
 *   if it exists in storage.
 */
export function resolveInitialAiHelpState(
  storage: StorageLike | null,
  requestedChatId: string | null | undefined,
  fallbackConversations: readonly AiConversation[],
): PersistedAiHelpState {
  const restored = readAiHelpState(storage, fallbackConversations);
  const trimmedId = requestedChatId?.trim() || "";

  if (
    trimmedId &&
    restored.conversations.some((conv) => conv.id === trimmedId)
  ) {
    return {
      conversations: restored.conversations,
      activeId: trimmedId,
    };
  }

  return {
    conversations: restored.conversations,
    activeId: null,
  };
}
