import type { ResponseFollowUpAction } from "./types.ts";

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
    label: "Quiz me on this topic",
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
