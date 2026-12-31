import { notFound } from "next/navigation";
import {
  INSTRUCTOR_UNAUTHORIZED_ERROR,
  isInstructorRole,
} from "./instructor-policy";
import {
  getCurrentUser,
  requireAuthenticatedUser,
  type AuthenticatedUser,
} from "./session";

export { INSTRUCTOR_UNAUTHORIZED_ERROR };

/**
 * Checks whether a server-verified user object has the database-backed
 * INSTRUCTOR role. Never inspects client-supplied values or env email matching.
 */
export function isAuthorizedInstructor(
  user: Pick<AuthenticatedUser, "role"> | null | undefined,
): boolean {
  if (!user) return false;
  return isInstructorRole(user.role);
}

/**
 * Returns the authenticated user only if their current database role is
 * INSTRUCTOR. Otherwise returns null (fails closed).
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
 *   instructor studio details.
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
