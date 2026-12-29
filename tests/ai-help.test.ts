import assert from "node:assert/strict";
import { describe, it } from "node:test";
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
        "Explain a difficult concept.",
        "Help me debug my code.",
        "Give me a step-by-step solution.",
        "Quiz me on a topic.",
      ],
    );
    assert.ok(INITIAL_MOCK_CONVERSATIONS.length >= 2);
    assert.ok(buildPlaceholderAiResponse("Help me debug my loop").includes("```ts"));
  });
});
