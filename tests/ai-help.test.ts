import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  AI_HELP_STORAGE_KEYS,
  appendMessageToConversation,
  createOrReuseEmptyConversation,
  deleteConversationAndResolveActive,
  readAiHelpState,
  renameConversation,
  resolveInitialAiHelpState,
  writeAiHelpState,
  type PersistedAiHelpState,
  type StorageLike,
} from "../src/features/ai-help/conversation-storage.ts";
import { tokenizeCode } from "../src/features/ai-help/highlight-code.ts";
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
import {
  findFirstPlaceholderRange,
  formatPromptForComposer,
  LEARNING_TOPIC_SHORTCUTS,
  RESPONSE_FOLLOW_UP_ACTIONS,
} from "../src/features/ai-help/learning-actions.ts";
import { EXPLAINIT_AI_SYSTEM_PROMPT } from "../src/features/ai-help/system-prompt.ts";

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

describe("ai-help learning actions and prompt templates", () => {
  it("provides the 4 editable learning action cards and populates composer cleanly", () => {
    assert.equal(SUGGESTED_PROMPTS.length, 4);
    assert.deepEqual(
      SUGGESTED_PROMPTS.map((item) => item.title),
      [
        "Explain a Concept",
        "Debug My Code",
        "Step-by-Step Solution",
        "Quiz Me",
      ],
    );

    for (const item of SUGGESTED_PROMPTS) {
      assert.ok(item.categoryLabel.length > 0);
      const draft = formatPromptForComposer(item.prompt);
      const range = findFirstPlaceholderRange(draft);
      assert.ok(
        range !== null,
        `Expected editable [placeholder] inside "${item.title}" prompt`,
      );
      const token = draft.slice(range.start, range.end);
      assert.ok(token.startsWith("[") && token.endsWith("]"));
    }

    assert.equal(findFirstPlaceholderRange("Plain prompt with no tokens"), null);
    assert.ok(INITIAL_MOCK_CONVERSATIONS.length >= 2);
    assert.ok(buildPlaceholderAiResponse("Help me debug my loop").includes("```ts"));
  });

  it("exposes the 3 contextual response follow-up actions and appends them cleanly", () => {
    assert.deepEqual(
      RESPONSE_FOLLOW_UP_ACTIONS.map((action) => action.label),
      ["Explain simpler", "Give another example", "Quiz me"],
    );

    for (const action of RESPONSE_FOLLOW_UP_ACTIONS) {
      assert.ok(action.prompt.trim().length > 10);
      assert.ok(action.ariaLabel.trim().length > 10);
    }

    // Simulating a learner clicking a follow-up action in an active conversation
    let seq = 0;
    const nextId = () => `follow-${++seq}`;
    const initial: PersistedAiHelpState = {
      activeId: "c-1",
      conversations: [
        {
          id: "c-1",
          title: "Binary Search",
          updatedLabel: "Today",
          messages: [
            {
              id: "u-1",
              role: "user",
              content: "Explain binary search.",
              timestampLabel: "10:00 AM",
            },
            {
              id: "a-1",
              role: "assistant",
              content: "Binary search halves the sorted search range.",
              timestampLabel: "10:00 AM",
            },
          ],
        },
      ],
    };

    const afterFollowUp = appendMessageToConversation(
      initial,
      "c-1",
      {
        id: "u-2",
        role: "user",
        content: RESPONSE_FOLLOW_UP_ACTIONS[0].prompt,
        timestampLabel: "10:01 AM",
      },
      nextId,
    ).state;

    assert.equal(afterFollowUp.conversations[0].messages.length, 3);
    assert.equal(afterFollowUp.conversations[0].messages[2].role, "user");
    assert.equal(
      afterFollowUp.conversations[0].messages[2].content,
      RESPONSE_FOLLOW_UP_ACTIONS[0].prompt,
    );
    assert.equal(afterFollowUp.conversations[0].title, "Binary Search");
  });

  it("includes structured beginner, math, and programming tutoring rules in system prompt", () => {
    const prompt = EXPLAINIT_AI_SYSTEM_PROMPT.toLowerCase();
    assert.ok(prompt.includes("beginner-friendly"));
    assert.ok(prompt.includes("analogy") || prompt.includes("analogies"));
    assert.ok(prompt.includes("line by line"));
    assert.ok(prompt.includes("mathematical"));
    assert.ok(prompt.includes("equation"));
    assert.ok(prompt.includes("worked example"));
    assert.ok(prompt.includes("time and space complexity"));
    assert.ok(prompt.includes("follow-up question"));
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

  it("opens a fresh new-chat landing page on /ai-help while restoring ?chat=<id> on refresh", () => {
    const storage = createMemoryStorage();
    const saved: PersistedAiHelpState = {
      activeId: "chat-2",
      conversations: [
        {
          id: "chat-1",
          title: "Recursion Notes",
          updatedLabel: "Today",
          messages: [
            {
              id: "m1",
              role: "user",
              content: "Explain recursion",
              timestampLabel: "9:00 AM",
            },
          ],
        },
        {
          id: "chat-2",
          title: "SQL Indexes",
          updatedLabel: "Today",
          messages: [
            {
              id: "m2",
              role: "user",
              content: "Explain B-trees",
              timestampLabel: "10:00 AM",
            },
          ],
        },
      ],
    };
    writeAiHelpState(storage, saved);

    // Direct sidebar navigation to /ai-help (no ?chat=) -> fresh landing page, chats preserved
    const freshVisit = resolveInitialAiHelpState(
      storage,
      null,
      INITIAL_MOCK_CONVERSATIONS,
    );
    assert.equal(freshVisit.activeId, null);
    assert.equal(freshVisit.conversations.length, 2);
    assert.equal(freshVisit.conversations[0].messages[0].content, "Explain recursion");

    // Refreshing active conversation /ai-help?chat=chat-2 -> restores exact chat
    const refreshed = resolveInitialAiHelpState(
      storage,
      "chat-2",
      INITIAL_MOCK_CONVERSATIONS,
    );
    assert.equal(refreshed.activeId, "chat-2");
    assert.equal(refreshed.conversations[1].messages[0].content, "Explain B-trees");

    // Unknown ?chat= param -> safe fresh landing page without deleting saved chats
    const unknown = resolveInitialAiHelpState(
      storage,
      "missing-chat",
      INITIAL_MOCK_CONVERSATIONS,
    );
    assert.equal(unknown.activeId, null);
    assert.equal(unknown.conversations.length, 2);
  });

  it("provides all 6 topic shortcuts with editable prompts and syntax-highlights code safely", () => {
    assert.deepEqual(
      LEARNING_TOPIC_SHORTCUTS.map((t) => t.label),
      [
        "Programming",
        "Data Structures & Algorithms",
        "Mathematics",
        "Computer Science",
        "Machine Learning",
        "General Learning",
      ],
    );
    for (const topic of LEARNING_TOPIC_SHORTCUTS) {
      assert.ok(topic.prompts.length >= 2);
      for (const p of topic.prompts) {
        assert.ok(findFirstPlaceholderRange(p.prompt) !== null);
      }
    }

    const pyTokens = tokenizeCode('def f(): # hi\n  return "ok" + 42', "python");
    assert.ok(pyTokens.some((t) => t.type === "keyword" && t.value === "def"));
    assert.ok(pyTokens.some((t) => t.type === "comment" && t.value === "# hi"));
    assert.ok(pyTokens.some((t) => t.type === "string" && t.value === '"ok"'));
    assert.ok(pyTokens.some((t) => t.type === "number" && t.value === "42"));

    const sqlTokens = tokenizeCode("-- lookup\nSELECT id FROM users", "sql");
    assert.ok(sqlTokens.some((t) => t.type === "comment" && t.value === "-- lookup"));
    assert.ok(sqlTokens.some((t) => t.type === "keyword" && t.value === "SELECT"));
  });
});
