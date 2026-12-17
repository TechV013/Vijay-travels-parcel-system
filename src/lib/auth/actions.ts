"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { z } from "zod";

import { query } from "@/lib/pg";
import {
  SESSION_COOKIE_NAME,
  comparePassword,
  createSession,
  deleteSession,
} from "@/lib/auth/dal";

export type LoginState = { error: string } | undefined;

const loginSchema = z.object({
  email: z.preprocess(
    (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
    z.email({ error: "Enter a valid email address." }),
  ),
  password: z
    .string({ error: "Enter your password." })
    .min(1, { error: "Enter your password." })
    .max(200, { error: "That password is too long." }),
});

export async function loginAction(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ?? "Check your details and try again.",
    };
  }

  const { email, password } = parsed.data;

  const rows = await query<{
    id: string;
    password_hash: string;
    is_active: boolean;
  }>(
    `SELECT id, password_hash, is_active
       FROM public.profiles
      WHERE lower(email) = $1
      LIMIT 1`,
    [email],
  );

  if (rows.length === 0) {
    return { error: "Incorrect email or password." };
  }

  const user = rows[0];

  if (!user.is_active) {
    return { error: "This account is inactive. Please contact the owner." };
  }

  const valid = await comparePassword(password, user.password_hash);
  if (!valid) {
    return { error: "Incorrect email or password." };
  }

  const sessionToken = await createSession(user.id);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });

  redirect("/dashboard");
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  // Clear cookie first so logout is immediate even if DB is slow/unreachable.
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });

  if (token) {
    // Best-effort cleanup; don't block logout. Expired sessions are also
    // cleaned during login and expire automatically.
    void deleteSession(token).catch((error) => {
      console.error("Unable to delete session during logout.", error);
    });
  }

  redirect("/login");
}
