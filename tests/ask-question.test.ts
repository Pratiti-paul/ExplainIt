import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createQuestionSchema,
  validateSingleTag,
} from "../src/features/questions/validation.ts";

describe("createQuestionSchema", () => {
  it("accepts short and very long question text with no tags or multiple tags", () => {
    const shortNoTags = createQuestionSchema.safeParse({
      content: "Why?",
      tags: [],
    });
    assert.equal(shortNoTags.success, true);

    const omittedTags = createQuestionSchema.safeParse({
      content: "How does garbage collection work?",
    });
    assert.equal(omittedTags.success, true);
    if (omittedTags.success) {
      assert.deepEqual(omittedTags.data.tags, []);
    }

    const longWithTags = createQuestionSchema.safeParse({
      content: "Detailed question text. ".repeat(600),
      tags: ["  Binary   Search ", "Very long descriptive tag name over twenty five chars"],
    });
    assert.equal(longWithTags.success, true);
    if (longWithTags.success) {
      assert.deepEqual(longWithTags.data.tags, [
        "Binary Search",
        "Very long descriptive tag name over twenty five chars",
      ]);
    }
  });

  it("requires non-empty question content", () => {
    assert.equal(
      createQuestionSchema.safeParse({ content: "   ", tags: [] }).success,
      false,
    );
  });

  it("strips privileged fields (authorId, status, viewCount)", () => {
    const result = createQuestionSchema.safeParse({
      content: "Explain recursion.",
      tags: ["DSA"],
      authorId: "forged-id",
      status: "SOLVED",
      viewCount: 999,
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal("authorId" in result.data, false);
      assert.equal("status" in result.data, false);
      assert.equal("viewCount" in result.data, false);
    }
  });

  it("prevents duplicate tags case-insensitively and enforces max 5 tags", () => {
    assert.equal(
      createQuestionSchema.safeParse({
        content: "Question text",
        tags: ["Python", "python"],
      }).success,
      false,
    );
    assert.equal(
      createQuestionSchema.safeParse({
        content: "Question text",
        tags: ["1", "2", "3", "4", "5", "6"],
      }).success,
      false,
    );
  });

  it("handles optional communityId for global vs community-linked questions", () => {
    const omitted = createQuestionSchema.safeParse({ content: "Global question" });
    assert.equal(omitted.success, true);
    if (omitted.success) assert.equal(omitted.data.communityId, null);

    const blank = createQuestionSchema.safeParse({
      content: "Blank community",
      communityId: "   ",
    });
    assert.equal(blank.success, true);
    if (blank.success) assert.equal(blank.data.communityId, null);

    const linked = createQuestionSchema.safeParse({
      content: "Community question",
      communityId: "  comm_123  ",
    });
    assert.equal(linked.success, true);
    if (linked.success) assert.equal(linked.data.communityId, "comm_123");
  });
});

describe("validateSingleTag", () => {
  it("trims whitespace, allows long tags, and blocks empty, duplicate, or >5 tags", () => {
    assert.deepEqual(validateSingleTag("  Binary   Search  ", []), {
      valid: true,
      tag: "Binary Search",
    });
    assert.equal(
      validateSingleTag("A very long tag name without artificial limits", [])
        .valid,
      true,
    );
    assert.equal(validateSingleTag("   ", []).valid, false);
    assert.equal(validateSingleTag("react", ["React"]).valid, false);
    assert.equal(
      validateSingleTag("Sixth", ["1", "2", "3", "4", "5"]).valid,
      false,
    );
  });
});
