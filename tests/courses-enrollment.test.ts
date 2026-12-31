import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateCourseProgress,
  getAdjacentLessons,
  resolveResumeLessonId,
} from "../src/features/courses/enrollment-utils.ts";
import {
  isSafeMarkdownHref,
  parseRichInlineSegments,
  parseRichMarkdownBlocks,
} from "../src/lib/markdown.ts";

describe("course progress and resume helpers", () => {
  it("calculates progress strictly across published lessons", () => {
    const empty = calculateCourseProgress([], new Set(["l-1"]));
    assert.deepEqual(empty, {
      completedCount: 0,
      totalPublishedCount: 0,
      percentage: 0,
      isComplete: false,
    });

    // Draft lesson completion ID ("draft-99") must NOT inflate progress above published count
    const partial = calculateCourseProgress(
      ["l-1", "l-2", "l-3", "l-4"],
      new Set(["l-1", "draft-99"]),
    );
    assert.deepEqual(partial, {
      completedCount: 1,
      totalPublishedCount: 4,
      percentage: 25,
      isComplete: false,
    });

    const full = calculateCourseProgress(
      ["l-1", "l-2"],
      new Set(["l-1", "l-2"]),
    );
    assert.deepEqual(full, {
      completedCount: 2,
      totalPublishedCount: 2,
      percentage: 100,
      isComplete: true,
    });
  });

  it("resumes from last accessed published lesson or first incomplete lesson", () => {
    const ordered = ["l-1", "l-2", "l-3"];

    assert.equal(
      resolveResumeLessonId(ordered, "l-2", new Set(["l-1"])),
      "l-2",
    );
    // If last accessed lesson was unpublished/removed, fall back to first uncompleted
    assert.equal(
      resolveResumeLessonId(ordered, "draft-old", new Set(["l-1"])),
      "l-2",
    );
    // All complete -> opens first lesson for review
    assert.equal(
      resolveResumeLessonId(ordered, null, new Set(["l-1", "l-2", "l-3"])),
      "l-1",
    );
    assert.equal(resolveResumeLessonId([], "l-1", new Set()), null);
  });

  it("computes previous and next adjacent lessons safely", () => {
    const ordered = [
      { id: "l-1", title: "One" },
      { id: "l-2", title: "Two" },
      { id: "l-3", title: "Three" },
    ];

    assert.deepEqual(getAdjacentLessons(ordered, "l-1"), {
      previous: null,
      next: { id: "l-2", title: "Two" },
    });
    assert.deepEqual(getAdjacentLessons(ordered, "l-2"), {
      previous: { id: "l-1", title: "One" },
      next: { id: "l-3", title: "Three" },
    });
    assert.deepEqual(getAdjacentLessons(ordered, "l-3"), {
      previous: { id: "l-2", title: "Two" },
      next: null,
    });
    assert.deepEqual(getAdjacentLessons(ordered, "missing"), {
      previous: null,
      next: null,
    });
  });
});

describe("safe rich Markdown parser", () => {
  it("parses headings, lists, paragraphs, tables, and fenced code blocks", () => {
    const md = [
      "## Overview",
      "Intro **bold** and *italic* with `O(n)`.",
      "",
      "- Point A",
      "- Point B",
      "",
      "1. Step 1",
      "2. Step 2",
      "",
      "| Col 1 | Col 2 |",
      "| --- | --- |",
      "| Val 1 | Val 2 |",
      "",
      "```python",
      "def f(x):",
      "    return x * 2",
      "```",
    ].join("\n");

    const blocks = parseRichMarkdownBlocks(md);
    assert.equal(blocks[0].type, "heading");
    assert.equal(blocks[1].type, "paragraph");
    assert.equal(blocks[2].type, "unordered-list");
    assert.equal(blocks[3].type, "ordered-list");
    assert.equal(blocks[4].type, "table");
    assert.equal(blocks[5].type, "code");
  });

  it("renders safe links and strips dangerous javascript/data schemes to plain text", () => {
    assert.equal(isSafeMarkdownHref("https://explainit.dev/docs"), true);
    assert.equal(isSafeMarkdownHref("/courses"), true);
    assert.equal(isSafeMarkdownHref("#section"), true);
    assert.equal(isSafeMarkdownHref("//evil.com"), false);
    assert.equal(isSafeMarkdownHref("javascript:alert(1)"), false);
    assert.equal(isSafeMarkdownHref("data:text/html,<script>"), false);

    const segs = parseRichInlineSegments(
      "Visit [Docs](https://example.com) or [Bad](javascript:alert(1)).",
    );
    assert.deepEqual(segs, [
      { type: "text", value: "Visit " },
      { type: "link", label: "Docs", href: "https://example.com" },
      { type: "text", value: " or " },
      { type: "text", value: "Bad" },
      { type: "text", value: "." },
    ]);
  });
});
