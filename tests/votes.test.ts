import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildQuestionOrderBy,
  mapAnswerRecord,
  mapQuestionRecord,
  parseQuestionSort,
} from "../src/features/questions/feed-query.ts";
import {
  toggleAnswerVoteSchema,
  toggleQuestionVoteSchema,
} from "../src/features/questions/validation.ts";

describe("vote validation schemas", () => {
  it("accepts valid questionId/answerId and strips forged userId/votesCount", () => {
    const q = toggleQuestionVoteSchema.safeParse({
      questionId: "  q-123  ",
      userId: "forged-user",
      votesCount: 999,
    });
    assert.equal(q.success, true);
    if (q.success) {
      assert.equal(q.data.questionId, "q-123");
      assert.equal("userId" in q.data, false);
      assert.equal("votesCount" in q.data, false);
    }

    const a = toggleAnswerVoteSchema.safeParse({
      answerId: "a-456",
      userId: "forged-user",
      votesCount: 500,
    });
    assert.equal(a.success, true);
    if (a.success) {
      assert.equal(a.data.answerId, "a-456");
      assert.equal("userId" in a.data, false);
      assert.equal("votesCount" in a.data, false);
    }
  });

  it("rejects empty IDs", () => {
    assert.equal(toggleQuestionVoteSchema.safeParse({ questionId: "   " }).success, false);
    assert.equal(toggleAnswerVoteSchema.safeParse({ answerId: "" }).success, false);
  });
});

describe("vote sorting and mapping", () => {
  it("parses votes sort and builds Prisma orderBy using votes._count", () => {
    assert.equal(parseQuestionSort("votes"), "votes");
    assert.deepEqual(buildQuestionOrderBy("votes"), [
      { votes: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ]);
  });

  it("maps votesCount and hasUpvoted accurately for both questions and answers", () => {
    const qMapped = mapQuestionRecord({
      id: "q-1",
      content: "Test",
      tags: [],
      status: "OPEN",
      viewCount: 1,
      createdAt: new Date("2026-12-29T02:00:00.000Z"),
      author: { username: "alice" },
      _count: { answers: 1, votes: 4 },
      votes: [{ id: "v-1" }],
    });
    assert.equal(qMapped.votesCount, 4);
    assert.equal(qMapped.hasUpvoted, true);

    const aMapped = mapAnswerRecord({
      id: "a-1",
      content: "Answer",
      isAccepted: false,
      createdAt: new Date("2026-12-29T02:00:00.000Z"),
      author: { username: "bob" },
      _count: { votes: 2 },
      votes: [],
    });
    assert.equal(aMapped.votesCount, 2);
    assert.equal(aMapped.hasUpvoted, false);
  });
});
