import type { UserRole } from "@/lib/db/types";

/** The minimum profile data the application shell needs. */
export type SessionProfile = {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
};

export type AuthState =
  | { status: "unauthenticated" }
  | { status: "no-profile"; userId: string }
  | { status: "inactive"; userId: string }
  | { status: "active"; userId: string; profile: SessionProfile };
