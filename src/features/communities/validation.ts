import { z } from "zod";
import {
  COMMUNITY_CATEGORIES,
  COMMUNITY_MAX_TAGS,
  type CreateCommunityErrors,
  type CreateCommunityFormValues,
} from "./types.ts";

export function normalizeCommunityTag(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function validateCommunityTag(
  raw: string,
  existingTags: readonly string[],
): { valid: true; tag: string } | { valid: false; error: string } {
  const tag = normalizeCommunityTag(raw);

  if (!tag) {
    return { valid: false, error: "Enter a tag before adding it." };
  }

  if (existingTags.length >= COMMUNITY_MAX_TAGS) {
    return {
      valid: false,
      error: `You can add up to ${COMMUNITY_MAX_TAGS} tags.`,
    };
  }

  const lower = tag.toLowerCase();
  if (existingTags.some((existing) => existing.toLowerCase() === lower)) {
    return { valid: false, error: "That tag has already been added." };
  }

  return { valid: true, tag };
}

export function slugifyCommunityName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || "community";
}

export function getCommunityMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => /^[a-zA-Z0-9]/.test(word));
  if (words.length === 0) return "CO";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export const createCommunitySchema = z.object({
  name: z.string().trim().min(1, "Please enter a community name."),
  description: z
    .string()
    .trim()
    .min(1, "Please add a short description for your community."),
  category: z.enum(COMMUNITY_CATEGORIES, {
    message: "Please select a valid category.",
  }),
  tags: z
    .array(z.string().transform(normalizeCommunityTag))
    .max(COMMUNITY_MAX_TAGS, `You can add up to ${COMMUNITY_MAX_TAGS} tags.`)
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

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;

export const communityMembershipSchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
});

export type CommunityMembershipInput = z.infer<
  typeof communityMembershipSchema
>;

export const updateCommunitySchema = createCommunitySchema.extend({
  communityId: z.string().trim().min(1, "Missing community identifier."),
});

export type UpdateCommunityInput = z.infer<typeof updateCommunitySchema>;

export const updateCommunityGuidelinesSchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
  guidelines: z
    .array(z.string().trim().min(1, "Guidelines cannot be empty."))
    .default([]),
});

export type UpdateCommunityGuidelinesInput = z.infer<
  typeof updateCommunityGuidelinesSchema
>;

export const manageCommunityMemberSchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
  memberId: z.string().trim().min(1, "Missing member identifier."),
});

export const transferOwnershipSchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
  targetMemberId: z.string().trim().min(1, "Please select a member."),
  retainOwnership: z.boolean().default(false),
});

export const moderateCommunityQuestionSchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
  questionId: z.string().trim().min(1, "Missing question identifier."),
});

export const deleteCommunitySchema = z.object({
  communityId: z.string().trim().min(1, "Missing community identifier."),
});

export function validateCreateCommunityForm(
  values: CreateCommunityFormValues,
):
  | { valid: true; data: CreateCommunityFormValues }
  | { valid: false; errors: CreateCommunityErrors } {
  const parsed = createCommunitySchema.safeParse(values);
  if (parsed.success) {
    return { valid: true, data: parsed.data };
  }

  const fieldErrors = parsed.error.flatten().fieldErrors;
  return {
    valid: false,
    errors: {
      name: fieldErrors.name?.[0],
      description: fieldErrors.description?.[0],
      category: fieldErrors.category?.[0],
      tags: fieldErrors.tags?.[0],
    },
  };
}
