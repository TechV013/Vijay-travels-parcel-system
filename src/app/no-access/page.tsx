import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LogOut, ShieldAlert, Truck } from "lucide-react";

import { logoutAction } from "@/lib/auth/actions";
import { getAuthState } from "@/lib/auth/dal";

export const metadata: Metadata = {
  title: "Access unavailable",
};

export default async function NoAccessPage() {
  const state = await getAuthState();

  if (state.status === "active") {
    redirect("/dashboard");
  }

  if (state.status === "unauthenticated") {
    redirect("/login");
  }

  const message =
    state.status === "inactive"
      ? "This account is currently inactive. Ask the owner to reactivate it, then sign in again."
      : "This account is signed in, but no access profile is linked to it yet. The owner needs to finish setting it up.";

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-navy-950 text-brand-400">
            <Truck className="size-5" strokeWidth={2.25} aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
              Vijay Travels
            </p>
            <p className="text-sm font-semibold text-slate-900">
              Transport Parcel System
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <ShieldAlert className="size-6" aria-hidden />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
            Access not available
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{message}</p>

          <form action={logoutAction} className="mt-6">
            <button
              type="submit"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <LogOut className="size-4" aria-hidden />
              Sign out
            </button>
          </form>
        </section>

        <p className="mt-5 text-center text-xs leading-5 text-slate-500">
          If you believe this is a mistake, contact the owner. Access is granted
          manually and never through public registration.
        </p>
      </div>
    </main>
  );
}
