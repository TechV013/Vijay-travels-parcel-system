import type { Metadata } from "next";
import {
  ChartColumn,
  Lock,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Sign in",
};

const features = [
  {
    icon: ShieldCheck,
    title: "Owner and operator roles",
    description: "Each account sees exactly the screens it is allowed to use.",
  },
  {
    icon: Lock,
    title: "Private by default",
    description: "No public sign-up and no password-reset surface.",
  },
  {
    icon: ChartColumn,
    title: "Accounting stays with the owner",
    description: "Reports and profit summaries never reach operator accounts.",
  },
];

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 top-1/3 size-80 rounded-full bg-navy-600/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-brand-500/10 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-brand-500 text-navy-950 shadow-lg shadow-black/25">
            <Truck className="size-5" strokeWidth={2.25} aria-hidden />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-brand-400">
              Vijay Travels
            </p>
            <p className="mt-0.5 text-sm font-semibold">
              Transport Parcel System
            </p>
          </div>
        </div>

        <div className="relative max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-400">
            Daily register
          </p>
          <p className="mt-3 text-4xl font-semibold leading-[1.15] tracking-tight">
            Every parcel, every rupee, one private register.
          </p>
          <p className="mt-4 text-sm leading-6 text-slate-300">
            A focused workspace for booking parcels, recording expenses, and
            keeping the day&apos;s accounts straight.
          </p>

          <ul className="mt-10 space-y-5">
            {features.map((feature) => (
              <li key={feature.title} className="flex gap-3.5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-brand-400 ring-1 ring-white/10">
                  <feature.icon className="size-4" aria-hidden />
                </span>
                <div>
                  <p className="text-sm font-medium text-white">
                    {feature.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-5 text-slate-400">
                    {feature.description}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-[11px] uppercase tracking-[0.18em] text-slate-500">
          Internal system · Vijay Travels
        </p>
      </aside>

      <main className="flex min-h-dvh items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-9 flex items-center gap-3 lg:hidden">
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

          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-600 ring-1 ring-slate-200">
              <Lock className="size-3" aria-hidden />
              Private access
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-slate-900">
              Sign in
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Use the account the owner created for you.
            </p>
          </div>

          <LoginForm />

          <p className="mt-8 border-t border-slate-200 pt-5 text-xs leading-5 text-slate-500">
            Access is managed by the owner. There is no public sign-up or
            self-service password reset in this system.
          </p>
        </div>
      </main>
    </div>
  );
}
