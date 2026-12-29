import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildQuestionOrderBy,
  buildQuestionsUrl,
  buildQuestionWhere,
  escapeLikePattern,
  mapQuestionRecord,
  parseQuestionFilter,
  parseQuestionPage,
  parseQuestionSort,
} from "../src/features/questions/feed-query.ts";

describe("question feed query parsing and URL building", () => {
  it("parses filter, sort, and page parameters safely", () => {
    assert.equal(parseQuestionFilter("answered"), "answered");
    assert.equal(parseQuestionFilter("unanswered"), "unanswered");
    assert.equal(parseQuestionFilter("mine"), "mine");
    assert.equal(parseQuestionFilter("solved"), "all");
    assert.equal(parseQuestionFilter("invalid"), "all");
    assert.equal(parseQuestionFilter(undefined), "all");

    assert.equal(parseQuestionSort("answers"), "answers");
    assert.equal(parseQuestionSort("votes"), "votes");
    assert.equal(parseQuestionSort("newest"), "newest");
    assert.equal(parseQuestionSort("invalid"), "newest");
    assert.equal(parseQuestionSort(undefined), "newest");

    assert.equal(parseQuestionPage("1"), 1);
    assert.equal(parseQuestionPage("3"), 3);
    assert.equal(parseQuestionPage("0"), 1);
    assert.equal(parseQuestionPage("-5"), 1);
    assert.equal(parseQuestionPage("999"), 10);
    assert.equal(parseQuestionPage("abc"), 1);
  });

  it("builds clean canonical /questions URLs", () => {
    assert.equal(buildQuestionsUrl({}), "/questions");
    assert.equal(
      buildQuestionsUrl({ query: "  React  ", filter: "answered", sort: "answers", page: 2 }),
      "/questions?q=React&filter=answered&sort=answers&page=2",
    );
    assert.equal(
      buildQuestionsUrl({ query: "", filter: "all", sort: "newest", page: 1 }),
      "/questions",
    );
  });
});

describe("PostgreSQL where/orderBy builders", () => {
  it("escapes LIKE wildcards safely", () => {
    assert.equal(escapeLikePattern("lower_bound 100% \\x"), "lower\\_bound 100\\% \\\\x");
  });

  it("builds Prisma where clauses for all, answered, unanswered, mine, and search IDs", () => {
    assert.deepEqual(buildQuestionWhere({ filter: "all" }), {});
    assert.deepEqual(buildQuestionWhere({ filter: "answered" }), {
      answers: { some: {} },
    });
    assert.deepEqual(buildQuestionWhere({ filter: "unanswered" }), {
      answers: { none: {} },
    });
    assert.deepEqual(
      buildQuestionWhere({ filter: "mine", viewerUserId: "user-123" }),
      { authorId: "user-123" },
    );
    assert.deepEqual(buildQuestionWhere({ filter: "mine" }), {
      authorId: "__unauthenticated__",
    });
    assert.deepEqual(
      buildQuestionWhere({
        filter: "answered",
        matchingIds: ["q1", "q2"],
      }),
      {
        AND: [{ answers: { some: {} } }, { id: { in: ["q1", "q2"] } }],
      },
    );
    assert.deepEqual(
      buildQuestionWhere({
        communityId: "comm-1",
        matchingIds: ["q1"],
      }),
      {
        AND: [{ communityId: "comm-1" }, { id: { in: ["q1"] } }],
      },
    );
  });

  it("builds orderBy clauses for newest and most answers", () => {
    assert.deepEqual(buildQuestionOrderBy("newest"), [
      { createdAt: "desc" },
      { id: "desc" },
    ]);
    assert.deepEqual(buildQuestionOrderBy("answers"), [
      { answers: { _count: "desc" } },
      { createdAt: "desc" },
      { id: "desc" },
    ]);
  });
});

describe("mapQuestionRecord", () => {
  it("maps only safe public question fields and never exposes private user info", () => {
    const rawRow = {
      id: "q-123",
      content: "Explain recursion.",
      tags: ["DSA", "CS"],
      status: "OPEN" as const,
      viewCount: 7,
      createdAt: new Date("2026-12-29T01:00:00.000Z"),
      author: {
        username: "ada_lovelace",
        email: "private@example.com",
        passwordHash: "secret-hash",
        name: "Ada Lovelace",
      },
      _count: { answers: 2, votes: 5 },
      votes: [{ id: "v-1" }],
    };

    const mapped = mapQuestionRecord(rawRow);
    assert.equal(mapped.id, "q-123");
    assert.equal(mapped.content, "Explain recursion.");
    assert.deepEqual(mapped.tags, ["DSA", "CS"]);
    assert.deepEqual(mapped.author, { username: "ada_lovelace" });
    assert.equal("email" in mapped.author, false);
    assert.equal("passwordHash" in mapped.author, false);
    assert.equal("name" in mapped.author, false);
    assert.equal(mapped.answersCount, 2);
    assert.equal(mapped.votesCount, 5);
    assert.equal(mapped.hasUpvoted, true);
    assert.equal(mapped.viewCount, 7);
    assert.equal(mapped.status, "OPEN");
    assert.equal(mapped.community, null);
    assert.equal(mapped.postedAtLabel, "Dec 29, 2026");

    const linked = mapQuestionRecord({
      ...rawRow,
      community: {
        id: "comm-1",
        slug: "cs-hub",
        name: "CS Hub",
      },
    });
    assert.deepEqual(linked.community, {
      id: "comm-1",
      slug: "cs-hub",
      name: "CS Hub",
    });
  });
});
