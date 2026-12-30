import type { AiConversation, SuggestedPrompt } from "../types.ts";

/**
 * Isolated mock data for Phase 6A (frontend-only AI Help UI).
 * Replace with real AI API streaming and Neon PostgreSQL persistence in Phase 6B.
 */
export const SUGGESTED_PROMPTS: readonly SuggestedPrompt[] = [
  {
    id: "explain-concept",
    categoryLabel: "Concept",
    title: "Explain a Concept",
    description: "Break a difficult topic down into clear, beginner-friendly steps.",
    prompt:
      "Explain [topic or concept] in simple, beginner-friendly terms. Use an everyday analogy, break it into clear steps, and include a short example.",
    icon: "thinktank",
  },
  {
    id: "debug-code",
    categoryLabel: "Debug",
    title: "Debug My Code",
    description: "Share your code and error to find the root cause and fix.",
    prompt: [
      "Help me debug this code:",
      "",
      "```",
      "[paste your code here]",
      "```",
      "",
      "What I expected: [expected behavior]",
      "What happened instead: [error or actual behavior]",
    ].join("\n"),
    icon: "debug",
  },
  {
    id: "step-by-step",
    categoryLabel: "Walkthrough",
    title: "Step-by-Step Solution",
    description: "Walk through a problem with clear reasoning at every step.",
    prompt: [
      "Walk me through a step-by-step solution for this problem:",
      "",
      "[describe your problem or paste the question]",
    ].join("\n"),
    icon: "questions",
  },
  {
    id: "quiz-me",
    categoryLabel: "Practice",
    title: "Quiz Me",
    description: "Test your understanding with targeted questions and feedback.",
    prompt:
      "Quiz me on [topic] with 3 short questions (one easy, one medium, one challenging). Wait for my answers before revealing the solutions.",
    icon: "recognition",
  },
] as const;

export const INITIAL_MOCK_CONVERSATIONS: readonly AiConversation[] = [
  {
    id: "mock-conv-binary-search",
    title: "Binary Search Loop Bug",
    updatedLabel: "Today",
    messages: [
      {
        id: "m-bs-1",
        role: "user",
        content:
          "Why does `mid = (low + high) / 2` sometimes cause an infinite loop when narrowing bounds?",
        timestampLabel: "10:12 AM",
      },
      {
        id: "m-bs-2",
        role: "assistant",
        timestampLabel: "10:12 AM",
        isPlaceholder: true,
        content: [
          "### Root Cause",
          "Two classic issues cause infinite loops in binary search: **integer floor rounding** when updating `low = mid`, and **overflow** on very large indices.",
          "### Safe Update Pattern",
          "When `low` and `high` are adjacent (`high === low + 1`), flooring `(low + high) / 2` always evaluates back to `low`. Always exclude `mid` once tested, or round `mid` up if assigning `low = mid`.",
          "```ts",
          "function binarySearch(nums: number[], target: number): number {",
          "  let low = 0;",
          "  let high = nums.length - 1;",
          "  while (low <= high) {",
          "    const mid = low + Math.floor((high - low) / 2);",
          "    if (nums[mid] === target) return mid;",
          "    if (nums[mid] < target) low = mid + 1;",
          "    else high = mid - 1;",
          "  }",
          "  return -1;",
          "}",
          "```",
          "- Use `low + Math.floor((high - low) / 2)` to avoid overflow.",
          "- Verify your invariant: the search interval strictly shrinks every iteration.",
        ].join("\n\n"),
      },
    ],
  },
  {
    id: "mock-conv-sql-indexes",
    title: "PostgreSQL Index Basics",
    updatedLabel: "Yesterday",
    messages: [
      {
        id: "m-sql-1",
        role: "user",
        content:
          "When should I add a composite B-tree index instead of two single-column indexes?",
        timestampLabel: "4:35 PM",
      },
      {
        id: "m-sql-2",
        role: "assistant",
        timestampLabel: "4:35 PM",
        isPlaceholder: true,
        content: [
          "### Rule of Thumb",
          "Use a **composite B-tree index** when queries regularly filter or sort by those columns together. Put the **equality column first**, then the range or `ORDER BY` column.",
          "```sql",
          "CREATE INDEX \"Question_communityId_createdAt_idx\"",
          "  ON \"Question\" (\"communityId\", \"createdAt\" DESC);",
          "```",
          "1. Equality lookup narrows straight to one community slice.",
          "2. Rows within that slice are already ordered by `createdAt`.",
          "3. Fewer write-amplification costs than maintaining redundant indexes.",
        ].join("\n\n"),
      },
    ],
  },
  {
    id: "mock-conv-big-o",
    title: "Understanding Big-O Growth",
    updatedLabel: "Dec 27",
    messages: [
      {
        id: "m-bo-1",
        role: "user",
        content: "Quiz me on Big-O complexity trade-offs.",
        timestampLabel: "2:05 PM",
      },
      {
        id: "m-bo-2",
        role: "assistant",
        timestampLabel: "2:05 PM",
        isPlaceholder: true,
        content: [
          "### Practice Check",
          "Try answering these three questions in your own words:",
          "1. Why is looking up a key in a hash map *O(1)* on average, yet *O(n)* in the worst case?",
          "2. If an algorithm performs `n` steps inside a loop that halves `n` each iteration, what is its complexity?",
          "3. When might an *O(n log n)* algorithm with better cache locality outperform an *O(n)* algorithm on small inputs?",
        ].join("\n\n"),
      },
    ],
  },
];

export function buildPlaceholderAiResponse(userPrompt: string): string {
  const lower = userPrompt.toLowerCase();

  if (lower.includes("debug") || lower.includes("bug") || lower.includes("stuck")) {
    return [
      "### Debugging Walkthrough *(Preview Response)*",
      "A reliable way to isolate this bug is to trace the **state invariant** on the smallest failing input.",
      "1. Write down the exact values of your loop variables before and after iteration 1.",
      "2. Check whether every branch strictly moves your pointers toward the base case.",
      "3. Watch for off-by-one boundaries (`<` vs `<=`).",
      "```ts",
      "// Example: strictly shrink the search window each step",
      "const mid = low + Math.floor((high - low) / 2);",
      "if (nums[mid] < target) {",
      "  low = mid + 1;",
      "} else {",
      "  high = mid - 1;",
      "}",
      "```",
      "*Note: Live AI reasoning will be connected in Phase 6B.*",
    ].join("\n\n");
  }

  if (lower.includes("quiz") || lower.includes("test me")) {
    return [
      "### Quick Concept Quiz *(Preview Response)*",
      "Here are three questions to test your intuition:",
      "1. Explain the core idea behind your topic in **two plain sentences**.",
      "2. What is one edge case or constraint where the standard approach slows down or fails?",
      "3. How would you compare the *time* and *space* trade-offs against an alternative approach?",
      "Reply with your answers to practice explaining them clearly. *Live AI feedback arrives in Phase 6B.*",
    ].join("\n\n");
  }

  if (lower.includes("step-by-step") || lower.includes("reverse") || lower.includes("solution")) {
    return [
      "### Step-by-Step Guide *(Preview Response)*",
      "1. **Clarify the inputs and output** — identify null, empty, or single-item edge cases.",
      "2. **Choose the minimal state** — keep only the pointers or accumulator needed for the invariant.",
      "3. **Walk a 3-element example** — update links safely before overwriting references.",
      "```ts",
      "let prev: ListNode | null = null;",
      "let curr = head;",
      "while (curr !== null) {",
      "  const next = curr.next;",
      "  curr.next = prev;",
      "  prev = curr;",
      "  curr = next;",
      "}",
      "return prev;",
      "```",
      "- **Time:** `O(n)` single pass.",
      "- **Space:** `O(1)` auxiliary pointers.",
      "*Note: Live AI API responses will be wired in Phase 6B.*",
    ].join("\n\n");
  }

  return [
    "### Guided Explanation *(Preview Response)*",
    `You asked: *"${userPrompt.trim().slice(0, 140)}"*`,
    "Here is how I'd structure understanding this topic:",
    "- **Mental model:** Anchor the concept to one concrete example before memorizing formal definitions.",
    "- **Mechanics:** Trace inputs → transformation → outputs one step at a time.",
    "- **Check yourself:** Try explaining why each step is necessary in your own words.",
    "*This is a local Phase 6A placeholder response. No external AI API is connected yet.*",
  ].join("\n\n");
}
