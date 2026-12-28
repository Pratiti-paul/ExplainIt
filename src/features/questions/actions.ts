"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createAnswerForUser,
  toggleAcceptedAnswerForUser,
  type AnswerFieldErrors,
} from "./answer-service";
import {
  createQuestionForUser,
  type QuestionFieldErrors,
} from "./service";

export interface CreateQuestionActionResult {
  success: false;
  message: string;
  fieldErrors?: QuestionFieldErrors;
}

export async function createQuestionAction(
  input: unknown,
): Promise<CreateQuestionActionResult> {
  const result = await createQuestionForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      redirect("/login?callbackUrl=%2Fquestions%2Fask");
    }

    return {
      success: false,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  revalidatePath("/questions");
  redirect(`/questions/${result.questionId}`);
}

export type CreateAnswerActionResult =
  | { success: true; answerId: string }
  | { success: false; message: string; fieldErrors?: AnswerFieldErrors };

export async function createAnswerAction(
  input: unknown,
): Promise<CreateAnswerActionResult> {
  const result = await createAnswerForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      const qid =
        input &&
        typeof input === "object" &&
        "questionId" in input &&
        typeof input.questionId === "string"
          ? encodeURIComponent(`/questions/${input.questionId}`)
          : encodeURIComponent("/questions");
      redirect(`/login?callbackUrl=${qid}`);
    }

    return {
      success: false,
      message: result.message,
      fieldErrors: result.fieldErrors,
    };
  }

  revalidatePath(`/questions/${result.questionId}`);
  revalidatePath("/questions");
  return { success: true, answerId: result.answerId };
}

export type ToggleAcceptedAnswerActionResult =
  | { success: true; status: "OPEN" | "SOLVED" }
  | { success: false; message: string };

export async function toggleAcceptedAnswerAction(
  input: unknown,
): Promise<ToggleAcceptedAnswerActionResult> {
  const result = await toggleAcceptedAnswerForUser(input);

  if (!result.success) {
    if (result.code === "unauthorized") {
      redirect("/login");
    }

    return {
      success: false,
      message: result.message,
    };
  }

  revalidatePath(`/questions/${result.questionId}`);
  revalidatePath("/questions");
  return { success: true, status: result.status };
}
