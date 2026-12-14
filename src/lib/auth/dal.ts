import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

import { query } from "@/lib/pg";
import type { AuthState, SessionProfile } from "@/lib/auth/types";

export const SESSION_COOKIE_NAME = "session_token";

/** Reads the opaque session token from the request cookie. */
export async function getSessionToken(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}

/**
 * Resolves the signed-in user and their role from the database.
 * The role is never read from cookies, headers, or client-supplied metadata.
 * An account without a profile, or with `is_active = false`, is denied.
 */
export const getAuthState = cache(async (): Promise<AuthState> => {
  const sessionToken = await getSessionToken();

  if (!sessionToken) {
    return { status: "unauthenticated" };
  }

  const rows = await query<{
    id: string;
    full_name: string;
    role: string;
    is_active: boolean;
  }>(
    `SELECT p.id, p.full_name, p.role, p.is_active
       FROM public.sessions s
       JOIN public.profiles p ON p.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [sessionToken],
  );

  if (rows.length === 0) {
    return { status: "unauthenticated" };
  }

  const profile = rows[0];

  if (!profile.is_active) {
    return { status: "inactive", userId: profile.id };
  }

  return {
    status: "active",
    userId: profile.id,
    profile: {
      id: profile.id,
      full_name: profile.full_name,
      role: profile.role as SessionProfile["role"],
      is_active: profile.is_active,
    },
  };
});

/** Guard for every business page and Server Action. Redirects rather than
 * returning a partial value, so callers can rely on an active profile. */
export async function requireProfile(): Promise<SessionProfile> {
  const state = await getAuthState();

  if (state.status === "active") {
    return state.profile;
  }

  if (state.status === "unauthenticated") {
    redirect("/login");
  }

  redirect("/no-access");
}

/** Admin-only guard. Use next to any admin data or destructive action. */
export async function requireAdmin(): Promise<SessionProfile> {
  const profile = await requireProfile();

  if (profile.role !== "admin") {
    redirect("/dashboard?notice=admin-only");
  }

  return profile;
}

/* ------------------------------------------------------------------ */
/* Session helpers                                                    */
/* ------------------------------------------------------------------ */

export async function createSession(userId: string): Promise<string> {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  // Opportunistically drop expired sessions so the table stays small.
  await query(`DELETE FROM public.sessions WHERE expires_at <= now()`);
  await query(
    `INSERT INTO public.sessions (id, user_id, expires_at) VALUES ($1, $2, $3)`,
    [token, userId, expiresAt],
  );

  return token;
}

export async function deleteSession(token: string): Promise<void> {
  await query(`DELETE FROM public.sessions WHERE id = $1`, [token]);
}

/* ------------------------------------------------------------------ */
/* Password helpers                                                   */
/* ------------------------------------------------------------------ */

export async function comparePassword(
  plainPassword: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, 10);
}
