import { redirect } from "next/navigation";
import { requireAuthorizedInstructor } from "@/lib/auth/instructor";

export const dynamic = "force-dynamic";

export default async function InstructorIndexPage() {
  await requireAuthorizedInstructor("/instructor/dashboard");
  redirect("/instructor/dashboard");
}
