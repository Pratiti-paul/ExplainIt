import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SAMPLE_QUESTIONS } from "../src/features/questions/data/sample-questions.ts";
import { filterAndSortQuestions } from "../src/features/questions/utils.ts";

describe("filterAndSortQuestions", () => {
  it("returns all sample questions sorted newest-first by default", () => {
    const result = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "",
      filter: "all",
      sort: "newest",
    });

    assert.equal(result.length, SAMPLE_QUESTIONS.length);
    for (let i = 1; i < result.length; i++) {
      assert.ok(result[i - 1].postedAtTimestamp >= result[i].postedAtTimestamp);
    }
  });

  it("filters accurately by unanswered and solved status", () => {
    const unanswered = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "",
      filter: "unanswered",
      sort: "newest",
    });
    const solved = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "",
      filter: "solved",
      sort: "newest",
    });

    assert.ok(unanswered.length > 0);
    assert.ok(solved.length > 0);
    assert.equal(unanswered.length + solved.length, SAMPLE_QUESTIONS.length);
    assert.ok(unanswered.every((q) => q.status === "unanswered"));
    assert.ok(solved.every((q) => q.status === "solved"));
  });

  it("searches across title, preview, category, and tags case-insensitively", () => {
    const byTitle = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "lower_bound",
      filter: "all",
      sort: "newest",
    });
    assert.equal(byTitle.length, 1);
    assert.equal(byTitle[0].id, "q-binary-search-bounds");

    const byPreview = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "data leakage",
      filter: "all",
      sort: "newest",
    });
    assert.equal(byPreview.length, 1);
    assert.equal(byPreview[0].id, "q-python-bias-variance-cv");

    const byCategory = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "Mathematics",
      filter: "all",
      sort: "newest",
    });
    assert.equal(byCategory.length, 1);

    const byTag = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "dbms",
      filter: "all",
      sort: "newest",
    });
    assert.equal(byTag.length, 2);
  });

  it("sorts by most votes and most answers", () => {
    const byVotes = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "",
      filter: "all",
      sort: "votes",
    });
    for (let i = 1; i < byVotes.length; i++) {
      assert.ok(byVotes[i - 1].upvotes >= byVotes[i].upvotes);
    }

    const byAnswers = filterAndSortQuestions(SAMPLE_QUESTIONS, {
      query: "",
      filter: "all",
      sort: "answers",
    });
    for (let i = 1; i < byAnswers.length; i++) {
      assert.ok(byAnswers[i - 1].answersCount >= byAnswers[i].answersCount);
    }
  });
});
