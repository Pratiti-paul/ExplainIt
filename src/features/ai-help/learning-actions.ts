import type { ResponseFollowUpAction } from "./types.ts";

export interface LearningTopicShortcut {
  id:
    | "programming"
    | "dsa"
    | "mathematics"
    | "computer-science"
    | "machine-learning"
    | "general-learning";
  label: string;
  prompts: readonly {
    title: string;
    prompt: string;
  }[];
}

export const LEARNING_TOPIC_SHORTCUTS: readonly LearningTopicShortcut[] = [
  {
    id: "programming",
    label: "Programming",
    prompts: [
      {
        title: "Debug my code",
        prompt:
          "Help me debug this code:\n\n```\n[paste your code here]\n```\n\nExpected: [expected behavior]\nActual: [error or actual behavior]",
      },
      {
        title: "Explain a snippet line by line",
        prompt:
          "Explain how this code works line by line in beginner-friendly language:\n\n```\n[paste your code here]\n```",
      },
    ],
  },
  {
    id: "dsa",
    label: "Data Structures & Algorithms",
    prompts: [
      {
        title: "Explain a data structure",
        prompt:
          "Explain [data structure, e.g. hash map or heap] using a simple analogy, core operations, and time complexity.",
      },
      {
        title: "Walk through an algorithm",
        prompt:
          "Walk me through [algorithm, e.g. binary search or BFS] step by step on a small example.",
      },
    ],
  },
  {
    id: "mathematics",
    label: "Mathematics",
    prompts: [
      {
        title: "Solve a math problem step by step",
        prompt:
          "Solve this problem step by step, defining each variable and explaining every step clearly:\n\n[paste your problem]",
      },
      {
        title: "Build intuition for a concept",
        prompt:
          "Give me geometric or everyday intuition for [math topic, e.g. Bayes' theorem or eigenvalues] with one worked example.",
      },
    ],
  },
  {
    id: "computer-science",
    label: "Computer Science",
    prompts: [
      {
        title: "Understand a core CS idea",
        prompt:
          "Explain [topic, e.g. processes vs threads or B-tree indexing] in simple terms with a practical analogy.",
      },
      {
        title: "Compare two concepts",
        prompt:
          "Compare [concept A] and [concept B]: when should I use each and what are the trade-offs?",
      },
    ],
  },
  {
    id: "machine-learning",
    label: "Machine Learning",
    prompts: [
      {
        title: "Intuition behind an ML model",
        prompt:
          "Explain how [model or technique, e.g. gradient descent or overfitting] works without heavy jargon.",
      },
      {
        title: "Evaluate model results",
        prompt:
          "Help me understand [metric, e.g. precision vs recall] with a concrete real-world example.",
      },
    ],
  },
  {
    id: "general-learning",
    label: "General Learning",
    prompts: [
      {
        title: "Explain a concept simply",
        prompt:
          "Explain [topic or concept] in simple, beginner-friendly terms using an everyday analogy and a short example.",
      },
      {
        title: "Quiz me to check understanding",
        prompt:
          "Quiz me on [topic] with 3 short questions (easy, medium, and challenging). Wait for my answers before revealing the solutions.",
      },
    ],
  },
] as const;

export const RESPONSE_FOLLOW_UP_ACTIONS: readonly ResponseFollowUpAction[] = [
  {
    id: "explain-simpler",
    label: "Explain simpler",
    ariaLabel: "Ask AI Help to explain this response more simply",
    prompt:
      "Explain your previous answer even more simply, using plain beginner-friendly language and an everyday analogy.",
  },
  {
    id: "another-example",
    label: "Give another example",
    ariaLabel: "Ask AI Help for another practical example",
    prompt:
      "Give me another practical example of this concept and walk through it step by step.",
  },
  {
    id: "quiz-me",
    label: "Quiz me",
    ariaLabel: "Ask AI Help to quiz you on this topic",
    prompt:
      "Quiz me on this topic with 3 short questions (one easy, one medium, one challenging) to check my understanding. Wait for my answers before revealing the solutions.",
  },
] as const;

export interface TextRange {
  start: number;
  end: number;
}

/**
 * Returns the character range of the first `[placeholder]` token inside a
 * drafted prompt so the composer can highlight it for immediate editing.
 */
export function findFirstPlaceholderRange(text: string): TextRange | null {
  const match = /\[[^\[\]\n]+\]/.exec(text);
  if (!match) return null;
  return {
    start: match.index,
    end: match.index + match[0].length,
  };
}

/**
 * Returns the editable prompt draft to place in the composer when a learner
 * clicks a welcome learning action card.
 */
export function formatPromptForComposer(templatePrompt: string): string {
  return templatePrompt.trim();
}
