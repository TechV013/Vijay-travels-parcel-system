import { AppShell } from "@/components/app-shell";
import { requireProfile } from "@/lib/auth/dal";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Defence in depth: the layout guards the shell, and every page guards
  // itself again so a nested segment can never render without an active user.
  const profile = await requireProfile();

  return <AppShell profile={profile}>{children}</AppShell>;
}
