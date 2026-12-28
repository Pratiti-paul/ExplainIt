import type { DiscoveryTopic } from "../types";

/**
 * Curated discovery suggestions for browsing questions.
 * These are static search shortcuts — not live analytics or popularity counts.
 */
export const DISCOVERY_TOPICS: readonly DiscoveryTopic[] = [
  { label: "Python", query: "Python" },
  { label: "DSA", query: "DSA" },
  { label: "Machine Learning", query: "Machine Learning" },
  { label: "SQL", query: "SQL" },
  { label: "React", query: "React" },
] as const;

export const DISCOVERY_TAGS: readonly string[] = [
  "Arrays",
  "Binary Search",
  "Python",
  "React",
  "Machine Learning",
  "DBMS",
] as const;
