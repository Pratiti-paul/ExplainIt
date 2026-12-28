import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    name: string;
    username: string;
    email: string;
    image?: string | null;
    sessionVersion: number;
    rememberMe?: boolean;
  }

  interface Session {
    user: {
      id: string;
      name: string;
      username: string;
      email: string;
      image?: string | null;
      sessionVersion: number;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    name: string;
    username: string;
    email: string;
    picture?: string | null;
    sessionVersion: number;
    rememberMe: boolean;
    sessionExpiresAt: number;
  }
}
