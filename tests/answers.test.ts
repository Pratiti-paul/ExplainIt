import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildAnswerOrderBy,
  mapAnswerRecord,
  parseAnswerSort,
} from "../src/features/questions/feed-query.ts";
import {
  createAnswerSchema,
  toggleAcceptedAnswerSchema,
} from "../src/features/questions/validation.ts";

describe("answer validation schemas", () => {
  it("accepts short and very long answer content and strips privileged fields", () => {
    const shortResult = createAnswerSchema.safeParse({
      questionId: "q-1",
      content: "Yes.",
      authorId: "forged-author",
      isAccepted: true,
    });
    assert.equal(shortResult.success, true);
    if (shortResult.success) {
      assert.equal(shortResult.data.content, "Yes.");
      assert.equal("authorId" in shortResult.data, false);
      assert.equal("isAccepted" in shortResult.data, false);
    }

    const longResult = createAnswerSchema.safeParse({
      questionId: "q-1",
      content: "Long explanation paragraph. ".repeat(500),
    });
    assert.equal(longResult.success, true);
  });

  it("rejects empty answer content or missing questionId", () => {
    assert.equal(
      createAnswerSchema.safeParse({ questionId: "q-1", content: "   " })
        .success,
      false,
    );
    assert.equal(
      createAnswerSchema.safeParse({ questionId: "", content: "Valid answer" })
        .success,
      false,
    );
  });

  it("validates toggleAcceptedAnswerSchema strictly", () => {
    assert.equal(
      toggleAcceptedAnswerSchema.safeParse({
        questionId: "q-1",
        answerId: "a-1",
        accept: true,
      }).success,
      true,
    );
    assert.equal(
      toggleAcceptedAnswerSchema.safeParse({
        questionId: "q-1",
        answerId: "a-1",
        accept: "true",
      }).success,
      false,
    );
  });
});

describe("answer sorting and mapping", () => {
  it("parses newest/oldest/votes sort and always orders accepted answer first", () => {
    assert.equal(parseAnswerSort(undefined), "newest");
    assert.equal(parseAnswerSort("invalid"), "newest");
    assert.equal(parseAnswerSort("oldest"), "oldest");
    assert.equal(parseAnswerSort("votes"), "votes");

    assert.deepEqual(buildAnswerOrderBy("newest"), [
      { isAccepted: "desc" },
      { createdAt: "desc" },
      { id: "desc" },
    ]);
    assert.deepEqual(buildAnswerOrderBy("oldest"), [
      { isAccepted: "desc" },
      { createdAt: "asc" },
      { id: "asc" },
    ]);
    assert.deepEqual(buildAnswerOrderBy("votes"), [
      { isAccepted: "desc" },
      { votes: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ]);
  });

  it("maps only safe public answer fields without leaking private user data", () => {
    const mapped = mapAnswerRecord({
      id: "a-1",
      content: "Clear answer.",
      isAccepted: true,
      createdAt: new Date("2026-12-29T02:00:00.000Z"),
      author: {
        username: "scholar_one",
        email: "private@example.com",
        passwordHash: "secret-hash",
        name: "Scholar One",
      } as { username: string },
      _count: { votes: 3 },
      votes: [{ id: "av-1" }],
    });

    assert.equal(mapped.votesCount, 3);
    assert.equal(mapped.hasUpvoted, true);

    assert.equal(mapped.id, "a-1");
    assert.equal(mapped.isAccepted, true);
    assert.deepEqual(mapped.author, { username: "scholar_one" });
    assert.equal("email" in mapped.author, false);
    assert.equal("passwordHash" in mapped.author, false);
    assert.equal("name" in mapped.author, false);
  });
});
