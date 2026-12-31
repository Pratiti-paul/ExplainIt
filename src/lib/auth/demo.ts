import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const demoLoginRequestSchema = z.object({
  role: z.enum(["student", "instructor"]),
});

export type DemoRole = z.infer<typeof demoLoginRequestSchema>["role"];

export interface DemoAvailability {
  studentAvailable: boolean;
  instructorAvailable: boolean;
}

export interface DemoCredentials {
  email: string;
  password: string;
  expectedRole: "STUDENT" | "INSTRUCTOR";
}

function normalizeEmail(raw: string | undefined): string {
  return (raw ?? "").trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return Boolean(email && EMAIL_PATTERN.test(email));
}

/**
 * Validates and returns server-only credentials for a requested demo account.
 *
 * Security invariants:
 * - Never exposes credentials to the browser.
 * - Rejects reusing COURSE_INSTRUCTOR_EMAIL as a demo account so the owner's
 *   personal instructor account can never be accessed via one-click demo login.
 * - Rejects configuring the same email for both student and instructor demos.
 */
export function readDemoCredentials(
  role: DemoRole,
  env: Record<string, string | undefined> = process.env,
): DemoCredentials | null {
  const ownerEmail = normalizeEmail(env.COURSE_INSTRUCTOR_EMAIL);
  const studentEmail = normalizeEmail(env.DEMO_STUDENT_EMAIL);
  const studentPassword = env.DEMO_STUDENT_PASSWORD ?? "";
  const instructorEmail = normalizeEmail(env.DEMO_INSTRUCTOR_EMAIL);
  const instructorPassword = env.DEMO_INSTRUCTOR_PASSWORD ?? "";

  if (
    isValidEmail(studentEmail) &&
    isValidEmail(instructorEmail) &&
    studentEmail === instructorEmail
  ) {
    return null;
  }

  if (role === "student") {
    if (!isValidEmail(studentEmail) || !studentPassword.trim()) {
      return null;
    }
    if (ownerEmail && studentEmail === ownerEmail) {
      return null;
    }
    return {
      email: studentEmail,
      password: studentPassword,
      expectedRole: "STUDENT",
    };
  }

  if (!isValidEmail(instructorEmail) || !instructorPassword.trim()) {
    return null;
  }
  if (ownerEmail && instructorEmail === ownerEmail) {
    return null;
  }
  return {
    email: instructorEmail,
    password: instructorPassword,
    expectedRole: "INSTRUCTOR",
  };
}

/**
 * Returns strictly boolean availability flags safe to pass from a Server
 * Component to the login UI. Never exposes emails, passwords, or env details.
 */
export function getDemoAvailability(
  env: Record<string, string | undefined> = process.env,
): DemoAvailability {
  return {
    studentAvailable: readDemoCredentials("student", env) !== null,
    instructorAvailable: readDemoCredentials("instructor", env) !== null,
  };
}
