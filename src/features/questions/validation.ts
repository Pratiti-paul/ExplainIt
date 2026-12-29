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
  communityId: z
    .string()
    .trim()
    .transform((value) => (value.length > 0 ? value : null))
    .nullable()
    .optional()
    .transform((value) => value ?? null),
});

export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

export const createAnswerSchema = z.object({
  questionId: z.string().trim().min(1, "Missing question identifier."),
  content: z.string().trim().min(1, "Please write your answer."),
});

export type CreateAnswerInput = z.infer<typeof createAnswerSchema>;

export const toggleAcceptedAnswerSchema = z.object({
  questionId: z.string().trim().min(1, "Missing question identifier."),
  answerId: z.string().trim().min(1, "Missing answer identifier."),
  accept: z.boolean(),
});

export type ToggleAcceptedAnswerInput = z.infer<
  typeof toggleAcceptedAnswerSchema
>;

export const toggleQuestionVoteSchema = z.object({
  questionId: z.string().trim().min(1, "Missing question identifier."),
});

export type ToggleQuestionVoteInput = z.infer<typeof toggleQuestionVoteSchema>;

export const toggleAnswerVoteSchema = z.object({
  answerId: z.string().trim().min(1, "Missing answer identifier."),
});

export type ToggleAnswerVoteInput = z.infer<typeof toggleAnswerVoteSchema>;
