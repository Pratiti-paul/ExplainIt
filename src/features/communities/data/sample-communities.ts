import type { CommunitySampleDiscussion } from "../types";

/**
 * Temporary sample discussion previews for Phase 5B.
 * Real community discussions will replace this module in Phase 5C.
 * Clearly labeled as sample content in the UI; never stored as DB records.
 */
const SAMPLE_DISCUSSIONS_BY_SLUG: Readonly<
  Record<string, readonly CommunitySampleDiscussion[]>
> = {
  "computer-science-hub": [
    {
      id: "cs-d1",
      content:
        "How do you intuitively distinguish when a greedy choice holds versus when dynamic programming is required?",
      authorUsername: "arjun_m",
      postedAtLabel: "Dec 27, 2026",
      tags: ["Algorithms", "Greedy", "DP"],
      votesCount: 18,
      answersCount: 4,
      isSolved: true,
    },
    {
      id: "cs-d2",
      content:
        "Why does PostgreSQL rely on MVCC instead of read locks, and how does vacuuming keep table bloat under control?",
      authorUsername: "meera_k",
      postedAtLabel: "Dec 25, 2026",
      tags: ["DBMS", "PostgreSQL"],
      votesCount: 14,
      answersCount: 3,
    },
  ],
  "ai-machine-learning": [
    {
      id: "ai-d1",
      content:
        "Why does scaling dot-product attention by 1/sqrt(d_k) stabilize gradients during transformer training?",
      authorUsername: "priya_v",
      postedAtLabel: "Dec 28, 2026",
      tags: ["Transformers", "Deep Learning"],
      votesCount: 24,
      answersCount: 5,
      isSolved: true,
    },
  ],
  "web-developers": [
    {
      id: "wd-d1",
      content:
        "What mental model makes React Server Components vs. Client Components click on the first try?",
      authorUsername: "ananya_b",
      postedAtLabel: "Dec 28, 2026",
      tags: ["React", "Next.js"],
      votesCount: 21,
      answersCount: 6,
      isSolved: true,
    },
  ],
  "data-science-circle": [
    {
      id: "ds-d1",
      content:
        "Why can a statistically significant A/B test still be a poor product decision without checking effect size?",
      authorUsername: "samira_c",
      postedAtLabel: "Dec 27, 2026",
      tags: ["Statistics", "Experimentation"],
      votesCount: 19,
      answersCount: 3,
      isSolved: true,
    },
  ],
  "mathematics-society": [
    {
      id: "ms-d1",
      content:
        "What is the best geometric intuition for eigenvectors, eigenvalues, and singular value decomposition (SVD)?",
      authorUsername: "leela_r",
      postedAtLabel: "Dec 26, 2026",
      tags: ["Linear Algebra", "SVD"],
      votesCount: 27,
      answersCount: 5,
      isSolved: true,
    },
  ],
  "competitive-programmers": [
    {
      id: "cp-d1",
      content:
        "How do you systematically spot monotonic predicates for binary search on the answer?",
      authorUsername: "ishaan_t",
      postedAtLabel: "Dec 28, 2026",
      tags: ["Binary Search", "Algorithms"],
      votesCount: 22,
      answersCount: 4,
    },
  ],
};

export function findSampleDiscussionsBySlug(
  slug: string,
): readonly CommunitySampleDiscussion[] {
  return SAMPLE_DISCUSSIONS_BY_SLUG[slug] ?? [];
}
