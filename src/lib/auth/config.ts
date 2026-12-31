import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { verifyAgainstDummyHash, verifyPassword } from "./password";
import { checkRateLimit } from "./rate-limit";
import { loginSchema } from "./validation";

const SHORT_SESSION_MAX_AGE_SECONDS = 24 * 60 * 60; // 24 hours
const LONG_SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60; // 30 days

const isProduction = process.env.NODE_ENV === "production";

export const SESSION_COOKIE_NAME = isProduction
  ? "__Secure-next-auth.session-token"
  : "next-auth.session-token";

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET?.trim() || undefined,
  session: {
    strategy: "jwt",
    maxAge: LONG_SESSION_MAX_AGE_SECONDS,
    updateAge: 60 * 60, // 1 hour
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  cookies: {
    sessionToken: {
      name: SESSION_COOKIE_NAME,
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: isProduction,
      },
    },
  },
  providers: [
    CredentialsProvider({
      id: "credentials",
      name: "Email and Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        rememberMe: { label: "Remember session", type: "text" },
      },
      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
          rememberMe:
            credentials?.rememberMe === "true" ||
            credentials?.rememberMe === "on",
        });

        if (!parsed.success) {
          return null;
        }

        const { email, password, rememberMe } = parsed.data;

        const forwardedFor = req?.headers?.["x-forwarded-for"];
        const realIp = req?.headers?.["x-real-ip"];
        const clientIp =
          (typeof forwardedFor === "string"
            ? forwardedFor.split(",")[0]?.trim()
            : undefined) ||
          (typeof realIp === "string" ? realIp.trim() : undefined) ||
          "unknown";

        const [ipCheck, emailCheck] = await Promise.all([
          checkRateLimit("loginPerIp", clientIp),
          checkRateLimit("loginPerEmail", email),
        ]);

        if (
          ipCheck.status === "unavailable" ||
          emailCheck.status === "unavailable"
        ) {
          throw new Error("RATE_LIMIT_UNAVAILABLE");
        }

        if (!ipCheck.allowed || !emailCheck.allowed) {
          throw new Error("RATE_LIMITED");
        }

        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            username: true,
            email: true,
            image: true,
            emailVerified: true,
            passwordHash: true,
            sessionVersion: true,
          },
        });

        if (!user) {
          await verifyAgainstDummyHash(password);
          return null;
        }

        const isValidPassword = await verifyPassword(
          password,
          user.passwordHash,
        );
        if (!isValidPassword) {
          return null;
        }

        // Enforce email verification only after validating credentials so
        // attackers cannot probe account verification status without a password.
        if (!user.emailVerified) {
          throw new Error("EMAIL_NOT_VERIFIED");
        }

        return {
          id: user.id,
          name: user.name,
          username: user.username,
          email: user.email,
          image: user.image,
          sessionVersion: user.sessionVersion,
          rememberMe,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const rememberMe = Boolean(user.rememberMe);
        const ttlMs =
          (rememberMe
            ? LONG_SESSION_MAX_AGE_SECONDS
            : SHORT_SESSION_MAX_AGE_SECONDS) * 1000;

        token.id = user.id;
        token.name = user.name;
        token.username = user.username;
        token.email = user.email;
        token.picture = user.image ?? null;
        token.sessionVersion = user.sessionVersion;
        token.rememberMe = rememberMe;
        token.sessionExpiresAt = Date.now() + ttlMs;
      }

      if (
        typeof token.sessionExpiresAt === "number" &&
        Date.now() >= token.sessionExpiresAt
      ) {
        return {
          ...token,
          id: "",
          sessionVersion: -1,
        };
      }

      return token;
    },
    async session({ session, token }) {
      if (
        !token.id ||
        typeof token.sessionVersion !== "number" ||
        token.sessionVersion < 0
      ) {
        return {
          ...session,
          user: undefined as unknown as typeof session.user,
          expires: new Date(0).toISOString(),
        };
      }

      session.user = {
        id: token.id,
        name: token.name,
        username: token.username,
        email: token.email,
        image: token.picture ?? null,
        sessionVersion: token.sessionVersion,
      };

      if (typeof token.sessionExpiresAt === "number") {
        session.expires = new Date(token.sessionExpiresAt).toISOString();
      }

      return session;
    },
  },
};
