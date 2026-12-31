import { timingSafeEqual } from "node:crypto";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const INSTRUCTOR_UNAUTHORIZED_ERROR =
  "You are not authorized to manage courses.";

/**
 * Normalizes an email address for consistent case-insensitive comparison.
 */
export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? "").trim().toLowerCase();
}

/**
 * Reads and validates COURSE_INSTRUCTOR_EMAIL from the server environment.
 * Returns null (fail closed) when missing, empty, or malformed.
 */
export function getAuthorizedInstructorEmail(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const normalized = normalizeEmail(env.COURSE_INSTRUCTOR_EMAIL);
  if (!normalized || !EMAIL_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

/**
 * Determines whether the provided email matches the configured
 * COURSE_INSTRUCTOR_EMAIL. Always fails closed when env config is missing
 * or invalid, or when the supplied email is empty/malformed.
 */
export function isAuthorizedInstructorEmail(
  email: string | null | undefined,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const expected = getAuthorizedInstructorEmail(env);
  if (!expected) return false;

  const actual = normalizeEmail(email);
  if (!actual || !EMAIL_PATTERN.test(actual)) return false;

  const expectedBytes = Buffer.from(expected, "utf8");
  const actualBytes = Buffer.from(actual, "utf8");
  if (expectedBytes.length !== actualBytes.length) return false;

  return timingSafeEqual(expectedBytes, actualBytes);
}
