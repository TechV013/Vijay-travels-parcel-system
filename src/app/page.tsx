import { redirect } from "next/navigation";

import { getAuthState } from "@/lib/auth/dal";

export default async function RootPage() {
  const state = await getAuthState();

  if (state.status === "active") {
    redirect("/dashboard");
  }

  if (state.status === "unauthenticated") {
    redirect("/login");
  }

  redirect("/no-access");
}
