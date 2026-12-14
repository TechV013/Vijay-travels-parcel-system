import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-5 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-8">
        <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-navy-700 ring-1 ring-slate-200">
          <Compass className="size-6" aria-hidden />
        </span>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          404
        </p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          This address does not match a screen in the register.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
        >
          Go to dashboard
        </Link>
      </div>
    </main>
  );
}
