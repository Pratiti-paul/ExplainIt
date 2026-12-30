import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildActivitySeries,
  formatDashboardDate,
  getGreetingForHour,
  mergeRecentActivity,
  truncatePreview,
} from "../src/features/dashboard/activity-utils.ts";

describe("dashboard activity utilities", () => {
  it("computes contextual greetings by hour", () => {
    assert.equal(getGreetingForHour(8), "Good morning");
    assert.equal(getGreetingForHour(14), "Good afternoon");
    assert.equal(getGreetingForHour(19), "Good evening");
    assert.equal(getGreetingForHour(2), "Welcome back");
  });

  it("formats dates and truncates previews cleanly", () => {
    const formatted = formatDashboardDate(new Date("2026-12-30T12:00:00Z"));
    assert.ok(formatted.includes("2026"));
    assert.equal(truncatePreview("  Hello   world  ", 50), "Hello world");
    assert.equal(truncatePreview("A".repeat(40), 15), `${"A".repeat(12)}...`);
    assert.equal(truncatePreview("   "), "");
  });

  it("returns zeroed activity buckets without fabricating data when no events exist", () => {
    const series = buildActivitySeries([], new Date("2026-12-30T12:00:00Z"));
    assert.equal(series.weekly.length, 7);
    assert.equal(series.monthly.length, 4);
    assert.equal(series.weeklyTotal, 0);
    assert.equal(series.monthlyTotal, 0);
    assert.ok(series.weekly.every((b) => b.total === 0));
    assert.ok(series.monthly.every((b) => b.total === 0));
  });

  it("buckets real events into weekly and monthly series accurately", () => {
    const now = new Date("2026-12-30T12:00:00Z");
    const series = buildActivitySeries(
      [
        { kind: "question", createdAt: new Date("2026-12-30T09:00:00Z") },
        { kind: "answer", createdAt: new Date("2026-12-28T10:00:00Z") },
        { kind: "community", createdAt: new Date("2026-12-20T10:00:00Z") },
        // Outside 28-day window -> excluded
        { kind: "question", createdAt: new Date("2026-11-01T10:00:00Z") },
      ],
      now,
    );

    assert.equal(series.weeklyTotal, 2);
    assert.equal(series.monthlyTotal, 3);
    assert.equal(series.weekly[6].questions, 1);
    assert.equal(series.weekly[6].total, 1);
    assert.equal(series.weekly[4].answers, 1);
    assert.equal(series.monthly[3].total, 2);
    assert.equal(series.monthly[2].communities, 1);
  });

  it("merges and sorts recent activity newest first with limit", () => {
    const merged = mergeRecentActivity(
      [
        {
          id: "old",
          kind: "question",
          title: "Old",
          subtitle: "s",
          href: "/questions/1",
          createdAt: new Date("2026-12-01T10:00:00Z"),
        },
        {
          id: "newest",
          kind: "answer",
          title: "Newest",
          subtitle: "s",
          href: "/questions/2",
          createdAt: new Date("2026-12-30T10:00:00Z"),
        },
        {
          id: "mid",
          kind: "community",
          title: "Mid",
          subtitle: "s",
          href: "/communities/cs",
          createdAt: new Date("2026-12-15T10:00:00Z"),
        },
      ],
      2,
    );

    assert.deepEqual(
      merged.map((item) => item.id),
      ["newest", "mid"],
    );
  });
});
