"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  deleteCommunityForUser,
  promoteCommunityMemberForUser,
  removeCommunityMemberForUser,
  removeQuestionFromCommunityForUser,
  restoreQuestionToCommunityForUser,
  transferCommunityOwnershipForUser,
  updateCommunityDetailsForUser,
  updateCommunityGuidelinesForUser,
} from "./management-service";
import {
  createCommunityForUser,
  joinCommunityForUser,
  leaveCommunityForUser,
  type CommunityFieldErrors,
} from "./service";
import type { CommunityMemberRole } from "./types";

export interface CreateCommunityActionResult {
  success: false;
  message: string;
  fieldErrors?: CommunityFieldErrors;
}

export async function createCommunityAction(
  input: unknown,
): Promise<CreateCommunityActionResult> {
  const result = await createCommunityForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      redirect("/login?callbackUrl=%2Fcommunities");
    }

    return {
      success: false,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  revalidatePath("/communities");
  redirect(`/communities/${result.slug}`);
}

export type MembershipActionResult =
  | {
      success: true;
      isMember: boolean;
      role: CommunityMemberRole | null;
      memberCount: number;
    }
  | {
      success: false;
      code: string;
      message: string;
    };

export async function joinCommunityAction(
  input: unknown,
): Promise<MembershipActionResult> {
  const result = await joinCommunityForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      redirect("/login?callbackUrl=%2Fcommunities");
    }

    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }

  revalidatePath("/communities");
  revalidatePath(`/communities/${result.slug}`);
  return {
    success: true,
    isMember: result.isMember,
    role: result.role,
    memberCount: result.memberCount,
  };
}

export async function leaveCommunityAction(
  input: unknown,
): Promise<MembershipActionResult> {
  const result = await leaveCommunityForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      redirect("/login?callbackUrl=%2Fcommunities");
    }

    return {
      success: false,
      code: result.code,
      message: result.message,
    };
  }

  revalidatePath("/communities");
  revalidatePath(`/communities/${result.slug}`);
  return {
    success: true,
    isMember: result.isMember,
    role: result.role,
    memberCount: result.memberCount,
  };
}

export type SimpleManagementActionResult =
  | { success: true; slug: string }
  | {
      success: false;
      code: string;
      message: string;
      fieldErrors?: CommunityFieldErrors;
    };

function revalidateCommunityPaths(slug: string, questionId?: string) {
  revalidatePath("/communities");
  revalidatePath(`/communities/${slug}`);
  revalidatePath(`/communities/${slug}/manage`);
  revalidatePath("/questions");
  if (questionId) {
    revalidatePath(`/questions/${questionId}`);
  }
}

export async function updateCommunityDetailsAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await updateCommunityDetailsForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug);
  return { success: true, slug: result.slug };
}

export async function updateCommunityGuidelinesAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await updateCommunityGuidelinesForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug);
  return { success: true, slug: result.slug };
}

export async function promoteCommunityMemberAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await promoteCommunityMemberForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug);
  return { success: true, slug: result.slug };
}

export async function removeCommunityMemberAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await removeCommunityMemberForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug);
  return { success: true, slug: result.slug };
}

export async function transferCommunityOwnershipAction(
  input: unknown,
): Promise<
  | { success: true; slug: string; retainedOwnership: boolean }
  | { success: false; code: string; message: string }
> {
  const result = await transferCommunityOwnershipForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return { success: false, code: result.code, message: result.message };
  }

  revalidateCommunityPaths(result.slug);
  if (!result.retainedOwnership) {
    redirect(`/communities/${result.slug}`);
  }
  return {
    success: true,
    slug: result.slug,
    retainedOwnership: result.retainedOwnership,
  };
}

export async function removeQuestionFromCommunityAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await removeQuestionFromCommunityForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug, result.questionId);
  return { success: true, slug: result.slug };
}

export async function restoreQuestionToCommunityAction(
  input: unknown,
): Promise<SimpleManagementActionResult> {
  const result = await restoreQuestionToCommunityForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return result;
  }

  revalidateCommunityPaths(result.slug, result.questionId);
  return { success: true, slug: result.slug };
}

export async function deleteCommunityAction(
  input: unknown,
): Promise<{ success: false; message: string }> {
  const result = await deleteCommunityForUser(input);
  if (!result.success) {
    if (result.code === "unauthorized") redirect("/login?callbackUrl=%2Fcommunities");
    return { success: false, message: result.message };
  }

  revalidatePath("/communities");
  revalidatePath("/questions");
  redirect("/communities");
}
