import { notFound } from "next/navigation";
import {
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isAuthorizedInstructorEmail,
} from "./instructor-policy";
import {
  getCurrentUser,
  requireAuthenticatedUser,
  type AuthenticatedUser,
} from "./session";

export { INSTRUCTOR_UNAUTHORIZED_ERROR };

/**
 * Checks whether a server-verified user object is the authorized instructor.
 */
export function isAuthorizedInstructor(
  user: Pick<AuthenticatedUser, "email"> | null | undefined,
): boolean {
  if (!user) return false;
  return isAuthorizedInstructorEmail(user.email);
}

/**
 * Returns the authenticated user only if they match COURSE_INSTRUCTOR_EMAIL.
 * Otherwise returns null (fails closed).
 */
export async function getAuthorizedInstructor(): Promise<AuthenticatedUser | null> {
  const user = await getCurrentUser();
  if (!user || !isAuthorizedInstructor(user)) {
    return null;
  }
  return user;
}

/**
 * Guards instructor-only server routes.
 * - Unauthenticated users are redirected to /login.
 * - Authenticated non-instructors receive a 404 response without exposing
 *   instructor studio details or configuration.
 */
export async function requireAuthorizedInstructor(
  callbackUrl: string = "/instructor/courses",
): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser(callbackUrl);
  if (!isAuthorizedInstructor(user)) {
    notFound();
  }
  return user;
}
