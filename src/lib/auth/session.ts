import type { UserRole } from "@prisma/client";
import { cache } from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { authOptions } from "./config";

export interface AuthenticatedUser {
  id: string;
  name: string;
  username: string;
  email: string;
  image: string | null;
  role: UserRole;
}

/**
 * Retrieves the current authenticated user after verifying BOTH the signed
 * Auth.js JWT cookie AND the user's current `sessionVersion` in PostgreSQL.
 *
 * Returns `null` when unauthenticated, expired, deleted, or invalidated by a
 * password reset. Never exposes `passwordHash` or internal token fields.
 */
export const getCurrentUser = cache(
  async (): Promise<AuthenticatedUser | null> => {
    if (!process.env.NEXTAUTH_SECRET?.trim()) {
      return null;
    }

    const session = await getServerSession(authOptions);
    if (
      !session?.user?.id ||
      typeof session.user.sessionVersion !== "number" ||
      session.user.sessionVersion < 0
    ) {
      return null;
    }

    if (session.expires && Date.parse(session.expires) <= Date.now()) {
      return null;
    }

    try {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          username: true,
          email: true,
          image: true,
          role: true,
          sessionVersion: true,
        },
      });

      if (!user || user.sessionVersion !== session.user.sessionVersion) {
        return null;
      }

      return {
        id: user.id,
        name: user.name,
        username: user.username,
        email: user.email,
        image: user.image,
        role: user.role,
      };
    } catch {
      // Fail closed if the database is unreachable or misconfigured.
      return null;
    }
  },
);

export async function requireAuthenticatedUser(
  callbackUrl: string = "/dashboard",
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    const encoded = encodeURIComponent(callbackUrl);
    redirect(`/login?callbackUrl=${encoded}`);
  }
  return user;
}
