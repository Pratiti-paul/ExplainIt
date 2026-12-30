import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AI_HELP_STORAGE_KEYS,
  appendMessageToConversation,
  createOrReuseEmptyConversation,
  deleteConversationAndResolveActive,
  readAiHelpState,
  renameConversation,
  writeAiHelpState,
  type PersistedAiHelpState,
  type StorageLike,
} from "../src/features/ai-help/conversation-storage.ts";
import {
  buildPlaceholderAiResponse,
  INITIAL_MOCK_CONVERSATIONS,
  SUGGESTED_PROMPTS,
} from "../src/features/ai-help/data/mock-conversations.ts";
import {
  deriveConversationTitle,
  parseInlineSegments,
  parseMessageBlocks,
} from "../src/features/ai-help/format-message.ts";

describe("ai-help message parser", () => {
  it("parses headings, paragraphs, lists, and fenced code blocks", () => {
    const sample = [
      "### Overview",
      "Binary search shrinks the range.",
      "",
      "- Check mid",
      "- Update bounds",
      "",
      "1. First step",
      "2. Second step",
      "",
      "```ts",
      "const mid = 0;",
      "```",
    ].join("\n");

    const blocks = parseMessageBlocks(sample);
    assert.equal(blocks.length, 5);
    assert.deepEqual(blocks[0], {
      type: "heading",
      level: 3,
      text: "Overview",
    });
    assert.deepEqual(blocks[1], {
      type: "paragraph",
      text: "Binary search shrinks the range.",
    });
    assert.deepEqual(blocks[2], {
      type: "unordered-list",
      items: ["Check mid", "Update bounds"],
    });
    assert.deepEqual(blocks[3], {
      type: "ordered-list",
      items: ["First step", "Second step"],
    });
    assert.deepEqual(blocks[4], {
      type: "code",
      language: "ts",
      code: "const mid = 0;",
    });
  });

  it("parses inline code, bold, and italic segments safely", () => {
    const segments = parseInlineSegments("Use `mid`, **invariant**, and *O(log n)*.");
    assert.deepEqual(segments, [
      { type: "text", value: "Use " },
      { type: "code", value: "mid" },
      { type: "text", value: ", " },
      { type: "bold", value: "invariant" },
      { type: "text", value: ", and " },
      { type: "italic", value: "O(log n)" },
      { type: "text", value: "." },
    ]);
  });

  it("derives concise conversation titles", () => {
    assert.equal(deriveConversationTitle("   "), "New Study Chat");
    assert.equal(deriveConversationTitle("Explain recursion"), "Explain recursion");
    assert.equal(
      deriveConversationTitle("A".repeat(60)),
      `${"A".repeat(39)}...`,
    );
  });
});

describe("ai-help Phase 6A mock dataset", () => {
  it("provides the 4 required suggested prompt cards and initial conversations", () => {
    assert.equal(SUGGESTED_PROMPTS.length, 4);
    assert.deepEqual(
      SUGGESTED_PROMPTS.map((item) => item.title),
      [
        "Understand a concept",
        "Debug my code",
        "Solve step by step",
        "Test my knowledge",
      ],
    );
    assert.ok(INITIAL_MOCK_CONVERSATIONS.length >= 2);
    assert.ok(buildPlaceholderAiResponse("Help me debug my loop").includes("```ts"));
  });
});

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe("ai-help conversation storage and New Chat behaviour", () => {
  it("creates multiple conversations, prevents duplicate empty New Chat, and preserves previous messages", () => {
    let seq = 0;
    const nextId = () => `conv-${++seq}`;

    let state: PersistedAiHelpState = { conversations: [], activeId: null };

    // First New Chat creates an empty conversation
    state = createOrReuseEmptyConversation(state, nextId);
    assert.equal(state.conversations.length, 1);
    const firstId = state.activeId!;
    assert.equal(firstId, "conv-1");

    // Repeated New Chat reuses the empty conversation (no duplicates)
    state = createOrReuseEmptyConversation(state, nextId);
    assert.equal(state.conversations.length, 1);
    assert.equal(state.activeId, firstId);

    // Send first user message -> auto-generates title
    const res1 = appendMessageToConversation(
      state,
      firstId,
      {
        id: "m-1",
        role: "user",
        content: "Explain dynamic programming briefly",
        timestampLabel: "10:00 AM",
      },
      nextId,
    );
    state = res1.state;
    assert.equal(state.conversations[0].title, "Explain dynamic programming briefly");

    // Duplicate message ID is ignored
    const dupRes = appendMessageToConversation(
      state,
      firstId,
      {
        id: "m-1",
        role: "user",
        content: "Duplicate",
        timestampLabel: "10:00 AM",
      },
      nextId,
    );
    assert.equal(dupRes.state.conversations[0].messages.length, 1);

    // New Chat now creates a second empty conversation while keeping the first intact
    state = createOrReuseEmptyConversation(state, nextId);
    assert.equal(state.conversations.length, 2);
    const secondId = state.activeId!;
    assert.notEqual(secondId, firstId);
    assert.equal(
      state.conversations.find((c) => c.id === firstId)?.messages.length,
      1,
    );

    // Switching back shows original messages untouched
    const switched = { ...state, activeId: firstId };
    assert.equal(
      switched.conversations.find((c) => c.id === switched.activeId)?.messages[0]
        .content,
      "Explain dynamic programming briefly",
    );
  });

  it("persists conversations, active ID, and manual renames across reload without overwriting custom titles", () => {
    const storage = createMemoryStorage();
    let seq = 0;
    const nextId = () => `c-${++seq}`;

    let state = createOrReuseEmptyConversation(
      { conversations: [], activeId: null },
      nextId,
    );
    const cid = state.activeId!;

    // Manual rename before first message sets isTitleCustom = true
    state = {
      ...state,
      conversations: renameConversation(state.conversations, cid, "My Custom Study Note"),
    };

    // Sending first message must NOT overwrite manually edited title
    state = appendMessageToConversation(
      state,
      cid,
      {
        id: "u-1",
        role: "user",
        content: "What is memoization?",
        timestampLabel: "11:00 AM",
      },
      nextId,
    ).state;
    state = appendMessageToConversation(
      state,
      cid,
      {
        id: "a-1",
        role: "assistant",
        content: "Memoization caches results.",
        timestampLabel: "11:00 AM",
        isPlaceholder: true,
      },
      nextId,
    ).state;

    writeAiHelpState(storage, state);

    // Simulated reload
    const restored = readAiHelpState(storage, INITIAL_MOCK_CONVERSATIONS);
    assert.equal(restored.activeId, cid);
    assert.equal(restored.conversations.length, 1);
    assert.equal(restored.conversations[0].title, "My Custom Study Note");
    assert.equal(restored.conversations[0].isTitleCustom, true);
    assert.equal(restored.conversations[0].messages.length, 2);
  });

  it("deletes only targeted conversation and resolves active conversation safely", () => {
    let seq = 0;
    const nextId = () => `fresh-${++seq}`;

    const base = {
      conversations: [
        { id: "c-1", title: "One", updatedLabel: "Now", messages: [] },
        { id: "c-2", title: "Two", updatedLabel: "Now", messages: [] },
      ],
      activeId: "c-1",
    };

    // Delete active conversation -> selects remaining c-2
    const afterFirstDelete = deleteConversationAndResolveActive(
      base,
      "c-1",
      nextId,
    );
    assert.equal(afterFirstDelete.conversations.length, 1);
    assert.equal(afterFirstDelete.conversations[0].id, "c-2");
    assert.equal(afterFirstDelete.activeId, "c-2");

    // Delete last remaining conversation -> creates fresh empty conversation
    const afterLastDelete = deleteConversationAndResolveActive(
      afterFirstDelete,
      "c-2",
      nextId,
    );
    assert.equal(afterLastDelete.conversations.length, 1);
    assert.equal(afterLastDelete.conversations[0].id, "fresh-1");
    assert.equal(afterLastDelete.activeId, "fresh-1");
    assert.equal(afterLastDelete.conversations[0].messages.length, 0);
  });

  it("recovers cleanly from missing, null, or corrupted localStorage data", () => {
    // Missing storage (SSR)
    const ssr = readAiHelpState(null, INITIAL_MOCK_CONVERSATIONS);
    assert.equal(ssr.conversations.length, INITIAL_MOCK_CONVERSATIONS.length);
    assert.equal(ssr.activeId, null);

    // Invalid JSON
    const badJson = createMemoryStorage();
    badJson.setItem(AI_HELP_STORAGE_KEYS.conversations, "{not valid json");
    const recoveredJson = readAiHelpState(badJson, INITIAL_MOCK_CONVERSATIONS);
    assert.equal(
      recoveredJson.conversations.length,
      INITIAL_MOCK_CONVERSATIONS.length,
    );

    // Invalid schema array
    const badSchema = createMemoryStorage();
    badSchema.setItem(
      AI_HELP_STORAGE_KEYS.conversations,
      JSON.stringify([{ bad: true }]),
    );
    badSchema.setItem(AI_HELP_STORAGE_KEYS.activeId, "ghost-id");
    const recoveredSchema = readAiHelpState(
      badSchema,
      INITIAL_MOCK_CONVERSATIONS,
    );
    assert.equal(
      recoveredSchema.conversations.length,
      INITIAL_MOCK_CONVERSATIONS.length,
    );
    assert.equal(recoveredSchema.activeId, null);
  });
});
