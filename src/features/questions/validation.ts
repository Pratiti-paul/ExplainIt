import { z } from "zod";

export const QUESTION_MAX_TAGS = 5;

export function normalizeTag(rawTag: string): string {
  return rawTag.trim().replace(/\s+/g, " ");
}

export function validateSingleTag(
  rawTag: string,
  existingTags: readonly string[],
): { valid: true; tag: string } | { valid: false; error: string } {
  const tag = normalizeTag(rawTag);

  if (!tag) {
    return { valid: false, error: "Enter a tag before adding it." };
  }

  if (existingTags.length >= QUESTION_MAX_TAGS) {
    return {
      valid: false,
      error: `You can add up to ${QUESTION_MAX_TAGS} tags.`,
    };
  }

  const normalizedLower = tag.toLowerCase();
  if (
    existingTags.some((existing) => existing.toLowerCase() === normalizedLower)
  ) {
    return { valid: false, error: "That tag has already been added." };
  }

  return { valid: true, tag };
}

export const createQuestionSchema = z.object({
  content: z.string().trim().min(1, "Please write your question."),
  tags: z
    .array(z.string().transform(normalizeTag))
    .max(QUESTION_MAX_TAGS, `You can add up to ${QUESTION_MAX_TAGS} tags.`)
    .refine(
      (tags) => tags.every((tag) => tag.length > 0),
      "Tags cannot be empty.",
    )
    .refine((tags) => {
      const seen = new Set<string>();
      for (const tag of tags) {
        const key = tag.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
      }
      return true;
    }, "Duplicate tags are not allowed.")
    .default([]),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;
