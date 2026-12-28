"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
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
