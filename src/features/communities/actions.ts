"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
