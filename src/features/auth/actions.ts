"use server";

import { Prisma } from "@prisma/client";
import { cookies, headers } from "next/headers";
import {
  createDevVerifyCookieValue,
  DEV_VERIFICATION_DISABLED_MESSAGE,
  DEV_VERIFY_COOKIE_NAME,
  DEV_VERIFY_COOKIE_TTL_MS,
  executeDevelopmentVerification,
  isDevelopmentVerificationEnabled,
  verifyDevVerifyCookieValue,
} from "@/lib/auth/dev-verification";
import {
  authEmailService,
  getAppBaseUrl,
  isEmailConfigured,
} from "@/lib/auth/email";
import {
  hashPassword,
  verifyAgainstDummyHash,
  verifyPassword,
} from "@/lib/auth/password";
import { checkRateLimit, extractClientIp } from "@/lib/auth/rate-limit";
import {
  EMAIL_VERIFICATION_TOKEN_TTL_MS,
  generatePasswordResetToken,
  hashToken,
  isTokenExpired,
  PASSWORD_RESET_TOKEN_TTL_MS,
} from "@/lib/auth/tokens";
import {
  forgotPasswordSchema,
  loginSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/auth/validation";
import {
  issueEmailVerificationToken,
  type VerificationPrismaLike,
} from "@/lib/auth/verification";
import { prisma } from "@/lib/prisma";

export type FieldErrors = Record<string, string[] | undefined>;

export interface ActionResult {
  success: boolean;
  message: string;
  fieldErrors?: FieldErrors;
  status?: "email_unavailable" | "verification_email_failed";
}

const RATE_LIMIT_UNAVAILABLE_MESSAGE =
  "This action is temporarily unavailable. Please try again in a moment.";

export async function registerUserAction(input: unknown): Promise<ActionResult> {
  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);

  const ipLimit = await checkRateLimit("registerPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }

  if (!ipLimit.allowed) {
    return {
      success: false,
      message: "Too many registration attempts. Please try again later.",
    };
  }

  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { name, username, email, password } = parsed.data;

  try {
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      const fieldErrors: FieldErrors = {};
      if (existing.email === email) {
        fieldErrors.email = ["An account with this email already exists."];
      }
      if (existing.username === username) {
        fieldErrors.username = ["This username is already taken."];
      }
      return {
        success: false,
        message: "An account with those details already exists.",
        fieldErrors,
      };
    }

    const passwordHash = await hashPassword(password);

    const createdUser = await prisma.user.create({
      data: {
        name,
        username,
        email,
        passwordHash,
        // Public registration always creates unverified STUDENT accounts.
        role: "STUDENT",
        emailVerified: null,
      },
      select: { id: true, name: true, email: true },
    });

    const verificationToken = await issueEmailVerificationToken(
      prisma as unknown as VerificationPrismaLike,
      createdUser.id,
      EMAIL_VERIFICATION_TOKEN_TTL_MS,
    );

    const verifyUrl = `${getAppBaseUrl()}/api/auth/verify-email?token=${encodeURIComponent(verificationToken.rawToken)}`;
    const delivery = await authEmailService.sendVerificationEmail({
      to: createdUser.email,
      name: createdUser.name,
      verifyUrl,
      expiresInMinutes: Math.round(EMAIL_VERIFICATION_TOKEN_TTL_MS / 60_000),
    });

    // Strictly in local development, issue a short-lived HMAC-signed pending
    // verification cookie (NOT a login session) so the user can verify this
    // newly registered test account on /verify-email without a real inbox.
    const nextAuthSecret = process.env.NEXTAUTH_SECRET?.trim() ?? "";
    if (isDevelopmentVerificationEnabled() && nextAuthSecret) {
      const cookieStore = await cookies();
      cookieStore.set({
        name: DEV_VERIFY_COOKIE_NAME,
        value: createDevVerifyCookieValue(createdUser.id, nextAuthSecret),
        httpOnly: true,
        sameSite: "lax",
        path: "/verify-email",
        secure: false,
        maxAge: Math.floor(DEV_VERIFY_COOKIE_TTL_MS / 1000),
      });
    }

    if (!delivery.delivered) {
      return {
        success: true,
        status: "verification_email_failed",
        message: isDevelopmentVerificationEnabled()
          ? "Your test account has been created. Email delivery is disabled or unavailable in development — verify it locally on the next screen."
          : "Your account has been created, but we couldn't send the verification email right now. Please request a new link below.",
      };
    }

    return {
      success: true,
      message:
        "Account created successfully. Please check your email to verify your account before logging in.",
    };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const target = Array.isArray(error.meta?.target)
        ? error.meta.target.map(String)
        : [];
      const fieldErrors: FieldErrors = {};
      if (target.includes("email")) {
        fieldErrors.email = ["An account with this email already exists."];
      }
      if (target.includes("username")) {
        fieldErrors.username = ["This username is already taken."];
      }
      return {
        success: false,
        message: "An account with those details already exists.",
        fieldErrors,
      };
    }

    console.error(
      "[auth-register] Registration failed:",
      error instanceof Error ? error.message : "unknown_error",
    );
    return {
      success: false,
      message:
        "Unable to create your account right now. Please verify database configuration and try again.",
    };
  }
}

export async function requestPasswordResetAction(
  input: unknown,
): Promise<ActionResult> {
  const genericSuccessMessage =
    "If an account matches that email address, a password reset link has been prepared.";

  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);

  const ipLimit = await checkRateLimit("forgotPasswordPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }

  if (!ipLimit.allowed) {
    return {
      success: false,
      message: "Too many reset requests. Please try again in a few minutes.",
    };
  }

  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { email } = parsed.data;

  const emailLimit = await checkRateLimit("forgotPasswordPerEmail", email);

  if (emailLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }

  if (!emailLimit.allowed) {
    // Still return generic response so callers cannot probe account activity.
    return {
      success: true,
      message: genericSuccessMessage,
    };
  }

  if (!isEmailConfigured()) {
    // Check email provider configuration before looking up users so callers
    // never learn whether an email is registered when delivery is unavailable.
    return {
      success: true,
      status: "email_unavailable",
      message:
        "Password reset email delivery is not configured on this environment yet. Please try again after email credentials are set up.",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      return {
        success: true,
        message: genericSuccessMessage,
      };
    }

    const { rawToken, tokenHash, expiresAt } = generatePasswordResetToken(
      PASSWORD_RESET_TOKEN_TTL_MS,
    );

    // Replace any existing unused reset tokens for this user atomically.
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({
        where: { userId: user.id },
      }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      }),
    ]);

    const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await authEmailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
      expiresInMinutes: Math.round(PASSWORD_RESET_TOKEN_TTL_MS / 60_000),
    });

    return {
      success: true,
      message: genericSuccessMessage,
    };
  } catch (error) {
    console.error("[auth-forgot] Password reset request failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      success: false,
      message: "Unable to process your request right now. Please try again later.",
    };
  }
}

export async function resendVerificationEmailAction(
  input: unknown,
): Promise<ActionResult> {
  const genericSuccessMessage =
    "If an unverified account matches that email address, a new verification link has been sent.";

  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);

  const ipLimit = await checkRateLimit("resendVerificationPerIp", clientIp);
  if (ipLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }
  if (!ipLimit.allowed) {
    return {
      success: false,
      message: "Too many verification requests. Please try again in a few minutes.",
    };
  }

  const parsed = resendVerificationSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please enter a valid email address.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { email } = parsed.data;

  const emailLimit = await checkRateLimit("resendVerificationPerEmail", email);
  if (emailLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }
  if (!emailLimit.allowed) {
    // Keep anti-enumeration response indistinguishable from success.
    return {
      success: true,
      message: genericSuccessMessage,
    };
  }

  if (!isEmailConfigured()) {
    return {
      success: true,
      status: "email_unavailable",
      message:
        "Email verification delivery is not configured on this environment yet. Please try again after email credentials are set up.",
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, name: true, email: true, emailVerified: true },
    });

    if (!user || user.emailVerified !== null) {
      return {
        success: true,
        message: genericSuccessMessage,
      };
    }

    const verificationToken = await issueEmailVerificationToken(
      prisma as unknown as VerificationPrismaLike,
      user.id,
      EMAIL_VERIFICATION_TOKEN_TTL_MS,
    );

    const verifyUrl = `${getAppBaseUrl()}/api/auth/verify-email?token=${encodeURIComponent(verificationToken.rawToken)}`;
    await authEmailService.sendVerificationEmail({
      to: user.email,
      name: user.name,
      verifyUrl,
      expiresInMinutes: Math.round(EMAIL_VERIFICATION_TOKEN_TTL_MS / 60_000),
    });

    return {
      success: true,
      message: genericSuccessMessage,
    };
  } catch (error) {
    console.error("[auth-verify-resend] Resend verification failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      success: false,
      message: "Unable to process your request right now. Please try again later.",
    };
  }
}

export async function validateResetTokenStatus(
  rawToken: string | null | undefined,
): Promise<"valid" | "missing" | "invalid_or_expired" | "unavailable"> {
  if (!rawToken || rawToken.trim().length < 20) {
    return "missing";
  }

  try {
    const tokenHash = hashToken(rawToken.trim());
    const record = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
      select: { expiresAt: true, usedAt: true },
    });

    if (!record || record.usedAt !== null || isTokenExpired(record.expiresAt)) {
      return "invalid_or_expired";
    }

    return "valid";
  } catch {
    return "unavailable";
  }
}

export async function resetPasswordAction(
  input: unknown,
): Promise<ActionResult> {
  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);

  const ipLimit = await checkRateLimit("resetPasswordPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }

  if (!ipLimit.allowed) {
    return {
      success: false,
      message: "Too many password reset attempts. Please try again later.",
    };
  }

  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please review the highlighted fields and try again.",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { token, password } = parsed.data;
  const tokenHash = hashToken(token);

  try {
    const newPasswordHash = await hashPassword(password);

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
        select: { id: true, userId: true, expiresAt: true, usedAt: true },
      });

      if (!record || record.usedAt !== null || isTokenExpired(record.expiresAt)) {
        return false;
      }

      // Atomic single-use claim to prevent race-condition reuse
      const claimed = await tx.passwordResetToken.updateMany({
        where: {
          id: record.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date() },
      });

      if (claimed.count !== 1) {
        return false;
      }

      // Update password and revoke all existing JWT + DB sessions
      await tx.user.update({
        where: { id: record.userId },
        data: {
          passwordHash: newPasswordHash,
          sessionVersion: { increment: 1 },
        },
      });

      await tx.session.deleteMany({
        where: { userId: record.userId },
      });

      // Remove any other outstanding reset tokens for this user
      await tx.passwordResetToken.deleteMany({
        where: {
          userId: record.userId,
          id: { not: record.id },
        },
      });

      return true;
    });

    if (!updated) {
      return {
        success: false,
        message:
          "This password reset link is invalid or has expired. Please request a new one.",
      };
    }

    return {
      success: true,
      message:
        "Your password has been updated and existing sessions have been signed out. Please log in with your new password.",
    };
  } catch (error) {
    console.error("[auth-reset] Password reset failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      success: false,
      message: "Unable to reset your password right now. Please try again later.",
    };
  }
}

/**
 * Development-only verification action.
 *
 * Security guarantees:
 * - Immediately fails closed when process.env.NODE_ENV !== "development".
 * - Never trusts client-supplied userId, role, or environment flags.
 * - Requires either the server-signed pending-verification cookie issued at
 *   signup OR valid email + password proof for an existing local test account.
 * - Updates only `emailVerified` and removes outstanding verification tokens.
 */
export async function verifyDevelopmentAccountAction(
  input: unknown,
): Promise<ActionResult> {
  if (!isDevelopmentVerificationEnabled()) {
    return {
      success: false,
      message: DEV_VERIFICATION_DISABLED_MESSAGE,
    };
  }

  const requestHeaders = await headers();
  const clientIp = extractClientIp(requestHeaders);
  const ipLimit = await checkRateLimit("verifyEmailPerIp", clientIp);

  if (ipLimit.status === "unavailable") {
    return {
      success: false,
      message: RATE_LIMIT_UNAVAILABLE_MESSAGE,
    };
  }
  if (!ipLimit.allowed) {
    return {
      success: false,
      message: "Too many verification attempts. Please try again in a few minutes.",
    };
  }

  const cookieStore = await cookies();
  const nextAuthSecret = process.env.NEXTAUTH_SECRET?.trim() ?? "";
  const pendingCookie = verifyDevVerifyCookieValue(
    cookieStore.get(DEV_VERIFY_COOKIE_NAME)?.value,
    nextAuthSecret,
  );

  let credentials: { email: string; password: string } | null = null;
  if (!pendingCookie) {
    const parsed = loginSchema.safeParse({
      ...(input && typeof input === "object" ? input : {}),
      rememberMe: false,
    });
    if (!parsed.success) {
      return {
        success: false,
        message: "Enter a valid email and password for your test account.",
      };
    }
    credentials = {
      email: parsed.data.email,
      password: parsed.data.password,
    };
  }

  try {
    const result = await executeDevelopmentVerification({
      nodeEnv: process.env.NODE_ENV,
      cookieUserId: pendingCookie?.userId ?? null,
      credentials,
      findUserById: (id) =>
        prisma.user.findUnique({
          where: { id },
          select: { id: true, emailVerified: true, passwordHash: true },
        }),
      findUserByEmail: (email) =>
        prisma.user.findUnique({
          where: { email },
          select: { id: true, emailVerified: true, passwordHash: true },
        }),
      verifyPasswordFn: verifyPassword,
      verifyDummyPasswordFn: async (password) => {
        await verifyAgainstDummyHash(password);
      },
      markUserVerified: async (id, verifiedAt) => {
        await prisma.$transaction([
          prisma.user.update({
            where: { id },
            data: { emailVerified: verifiedAt },
          }),
          prisma.emailVerificationToken.deleteMany({
            where: { userId: id },
          }),
        ]);
      },
    });

    if (result.success && pendingCookie) {
      cookieStore.delete({
        name: DEV_VERIFY_COOKIE_NAME,
        path: "/verify-email",
      });
    }

    return result;
  } catch (error) {
    console.error("[auth-dev-verify] Development verification failed:", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      success: false,
      message: "Unable to verify this test account right now.",
    };
  }
}
