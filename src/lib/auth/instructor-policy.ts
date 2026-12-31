export type InstructorRoleValue = "STUDENT" | "INSTRUCTOR";

export const INSTRUCTOR_UNAUTHORIZED_ERROR =
  "You are not authorized to manage courses.";

/**
 * Checks whether a database-backed UserRole value grants instructor privileges.
 * Fails closed for any missing, unknown, or non-INSTRUCTOR value.
 */
export function isInstructorRole(
  role: string | null | undefined,
): role is "INSTRUCTOR" {
  return role === "INSTRUCTOR";
}
