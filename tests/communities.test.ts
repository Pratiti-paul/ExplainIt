import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildCommunitiesUrl,
  buildCommunityWhere,
  escapeLikePattern,
  mapCommunitySummaryRecord,
  parseCommunityCategory,
  parseCommunityPage,
  parseCommunityScope,
  pickAvailableSlug,
} from "../src/features/communities/query-helpers.ts";
import {
  communityMembershipSchema,
  createCommunitySchema,
  deleteCommunitySchema,
  getCommunityMonogram,
  manageCommunityMemberSchema,
  moderateCommunityQuestionSchema,
  slugifyCommunityName,
  transferOwnershipSchema,
  updateCommunityGuidelinesSchema,
  updateCommunitySchema,
  validateCommunityTag,
  validateCreateCommunityForm,
} from "../src/features/communities/validation.ts";

describe("community validation schemas", () => {
  it("validates required fields, strips forged privileged fields, and enforces max 5 unique tags", () => {
    const parsed = createCommunitySchema.safeParse({
      name: "  Systems Study Group  ",
      description: "  Deep dives into OS and networking.  ",
      category: "Computer Science",
      tags: ["  OS  ", "Networking"],
      createdById: "forged-owner",
      role: "OWNER",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.name, "Systems Study Group");
      assert.equal(parsed.data.description, "Deep dives into OS and networking.");
      assert.deepEqual(parsed.data.tags, ["OS", "Networking"]);
      assert.equal("createdById" in parsed.data, false);
      assert.equal("role" in parsed.data, false);
    }

    const empty = validateCreateCommunityForm({
      name: "   ",
      description: "",
      category: "Computer Science",
      tags: [],
    });
    assert.equal(empty.valid, false);
    if (!empty.valid) {
      assert.ok(empty.errors.name);
      assert.ok(empty.errors.description);
    }

    assert.equal(
      createCommunitySchema.safeParse({
        name: "Math Lab",
        description: "Proofs and intuition.",
        category: "Mathematics",
        tags: ["Calculus", "calculus"],
      }).success,
      false,
    );

    assert.equal(
      createCommunitySchema.safeParse({
        name: "AI Lab",
        description: "Paper discussions.",
        category: "Artificial Intelligence",
        tags: ["a", "b", "c", "d", "e", "f"],
      }).success,
      false,
    );
  });

  it("validates membership schema and strips forged userId/role", () => {
    const parsed = communityMembershipSchema.safeParse({
      communityId: "  comm-123  ",
      userId: "forged-user",
      role: "OWNER",
    });
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(parsed.data.communityId, "comm-123");
      assert.equal("userId" in parsed.data, false);
      assert.equal("role" in parsed.data, false);
    }

    assert.equal(
      communityMembershipSchema.safeParse({ communityId: "   " }).success,
      false,
    );
  });

  it("validates individual tags, slugs, and monograms", () => {
    assert.equal(validateCommunityTag("  Python  ", []).valid, true);
    assert.equal(validateCommunityTag("   ", []).valid, false);
    assert.equal(validateCommunityTag("python", ["Python"]).valid, false);
    assert.equal(
      validateCommunityTag("extra", ["a", "b", "c", "d", "e"]).valid,
      false,
    );
    assert.equal(
      slugifyCommunityName("AI & Machine Learning!"),
      "ai-machine-learning",
    );
    assert.equal(getCommunityMonogram("Computer Science Hub"), "CS");
    assert.equal(getCommunityMonogram("Algorithms"), "AL");
  });
});

describe("community query helpers", () => {
  it("resolves slug collisions deterministically", () => {
    assert.equal(pickAvailableSlug("cs-hub", new Set()), "cs-hub");
    assert.equal(pickAvailableSlug("cs-hub", new Set(["cs-hub"])), "cs-hub-2");
    assert.equal(
      pickAvailableSlug("cs-hub", new Set(["cs-hub", "cs-hub-2", "cs-hub-3"])),
      "cs-hub-4",
    );
  });

  it("parses category, scope, and page parameters safely", () => {
    assert.equal(parseCommunityCategory(undefined), "All");
    assert.equal(parseCommunityCategory("Invalid"), "All");
    assert.equal(parseCommunityCategory("Data Science"), "Data Science");
    assert.equal(parseCommunityScope("mine"), "mine");
    assert.equal(parseCommunityScope("other"), "all");
    assert.equal(parseCommunityPage("-3"), 1);
    assert.equal(parseCommunityPage("999"), 10);
  });

  it("escapes LIKE wildcards and builds safe Prisma where clauses", () => {
    assert.equal(escapeLikePattern("50%_done\\"), "50\\%\\_done\\\\");

    assert.deepEqual(buildCommunityWhere({}), {});
    assert.deepEqual(
      buildCommunityWhere({ category: "Mathematics" }),
      { category: "Mathematics" },
    );
    assert.deepEqual(
      buildCommunityWhere({ scope: "mine" }),
      { members: { some: { userId: "__unauthenticated__" } } },
    );
    assert.deepEqual(
      buildCommunityWhere({
        category: "Computer Science",
        scope: "mine",
        matchingIds: ["c-1", "c-2"],
        viewerUserId: "u-1",
      }),
      {
        AND: [
          { category: "Computer Science" },
          { members: { some: { userId: "u-1" } } },
          { id: { in: ["c-1", "c-2"] } },
        ],
      },
    );
  });

  it("builds canonical /communities URLs and maps only safe public fields", () => {
    assert.equal(buildCommunitiesUrl({}), "/communities");
    assert.equal(
      buildCommunitiesUrl({
        query: "python",
        category: "Data Science",
        scope: "mine",
        page: 2,
      }),
      "/communities?q=python&category=Data+Science&scope=mine&page=2",
    );

    const mapped = mapCommunitySummaryRecord({
      id: "c-1",
      slug: "ml-circle",
      name: "ML Circle",
      description: "Study papers together.",
      category: "Artificial Intelligence",
      tags: ["ML"],
      createdAt: new Date("2026-12-29T00:00:00.000Z"),
      createdBy: {
        username: "founder_one",
        email: "secret@example.com",
        passwordHash: "hash",
      } as { username: string },
      _count: { members: 3 },
      members: [{ role: "OWNER" }],
    });

    assert.equal(mapped.memberCount, 3);
    assert.equal(mapped.isMember, true);
    assert.equal(mapped.viewerRole, "OWNER");
    assert.equal(mapped.createdByUsername, "founder_one");
    assert.equal("email" in mapped, false);
  });

  it("validates Phase 5D management, guidelines, ownership, moderation, and delete schemas", () => {
    assert.equal(
      updateCommunitySchema.safeParse({
        communityId: "c-1",
        name: "Updated Name",
        description: "Updated description",
        category: "Data Science",
        tags: ["SQL"],
        slug: "forged-slug",
        createdById: "forged-user",
      }).success,
      true,
    );

    const guidelinesParsed = updateCommunityGuidelinesSchema.safeParse({
      communityId: "c-1",
      guidelines: ["  Explain your reasoning  ", "Be respectful"],
    });
    assert.equal(guidelinesParsed.success, true);
    if (guidelinesParsed.success) {
      assert.deepEqual(guidelinesParsed.data.guidelines, [
        "Explain your reasoning",
        "Be respectful",
      ]);
    }
    assert.equal(
      updateCommunityGuidelinesSchema.safeParse({
        communityId: "c-1",
        guidelines: ["   "],
      }).success,
      false,
    );

    const transferParsed = transferOwnershipSchema.safeParse({
      communityId: "c-1",
      targetMemberId: "m-2",
    });
    assert.equal(transferParsed.success, true);
    if (transferParsed.success) {
      assert.equal(transferParsed.data.retainOwnership, false);
    }

    assert.equal(
      manageCommunityMemberSchema.safeParse({
        communityId: "c-1",
        memberId: "m-2",
      }).success,
      true,
    );
    assert.equal(
      moderateCommunityQuestionSchema.safeParse({
        communityId: "c-1",
        questionId: "q-1",
      }).success,
      true,
    );
    assert.equal(
      deleteCommunitySchema.safeParse({ communityId: "c-1" }).success,
      true,
    );
  });
});
