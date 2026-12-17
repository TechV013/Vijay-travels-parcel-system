import Link from "next/link";

import {
  ArrowRight,
  CalendarDays,
  MapPinned,
  Package,
  ReceiptIndianRupee,
  Route,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { formatInr, todayInIndia } from "@/lib/format";
import { roleLabels } from "@/lib/navigation";
import { query } from "@/lib/pg";
import { PARCEL_DESTINATIONS, parcelRouteLabel } from "@/lib/parcels/schema";

export const metadata = { title: "Dashboard" };

type SearchParams = { period?: string; date?: string; notice?: string };

function isIsoDate(value: string | undefined): value is string {
  return !!value && /^d{4}-d{2}-d{2}$/.test(value);
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const profile = await requireProfile();
  const sp = await searchParams;
  const isAdmin = profile.role === "admin";
  const today = todayInIndia();

  const period = sp.period === "all" ? "all" : sp.period === "day" ? "day" : "today";
  const selectedDate = period === "day" && isIsoDate(sp.date) ? sp.date : today;
  const activeDate = period === "all" ? null : selectedDate;

  let parcelAgg: { total_parcels: number; total_collection: number }[];
  let expenseAgg: { total_expenses: number }[];
  let routeRows: { destination: string; parcel_count: number; collection_amount: number }[];
  let modeRows: { payment_mode: string | null; parcel_count: number; collection_amount: number }[];

  try {
    const parcelWhere = activeDate
      ? "WHERE archived_at IS NULL AND booking_date = $1"
      : "WHERE archived_at IS NULL";
    const expenseWhere = activeDate
      ? "WHERE archived_at IS NULL AND expense_date = $1"
      : "WHERE archived_at IS NULL";
    const params = activeDate ? [activeDate] : [];

    [parcelAgg, expenseAgg, routeRows, modeRows] = await Promise.all([
      query<{ total_parcels: number; total_collection: number }>(
        "SELECT COUNT(*)::int AS total_parcels, COALESCE(SUM(collection_amount),0)::float AS total_collection FROM public.parcels " +
          parcelWhere,
        params,
      ),
      query<{ total_expenses: number }>(
        "SELECT COALESCE(SUM(amount),0)::float AS total_expenses FROM public.expenses " + expenseWhere,
        params,
      ),
      query<{ destination: string; parcel_count: number; collection_amount: number }>(
        "SELECT destination, COUNT(*)::int AS parcel_count, COALESCE(SUM(collection_amount),0)::float AS collection_amount FROM public.parcels " +
          parcelWhere +
          " GROUP BY destination ORDER BY collection_amount DESC",
        params,
      ),
      query<{ payment_mode: string | null; parcel_count: number; collection_amount: number }>(
        "SELECT payment_mode, COUNT(*)::int AS parcel_count, COALESCE(SUM(collection_amount),0)::float AS collection_amount FROM public.parcels " +
          parcelWhere +
          " GROUP BY payment_mode ORDER BY collection_amount DESC",
        params,
      ),
    ]);
  } catch (error) {
    console.error("Unable to load dashboard aggregates.", error instanceof Error ? error.message : error);
    throw new Error("Unable to load dashboard totals.");
  }

  const totalParcels = parcelAgg[0]?.total_parcels ?? 0;
  const totalCollection = parcelAgg[0]?.total_collection ?? 0;
  const totalExpenses = expenseAgg[0]?.total_expenses ?? 0;
  const netProfit = totalCollection - totalExpenses;
  const cashRow = modeRows.find((r) => r.payment_mode === "cash");
  const upiRow = modeRows.find((r) => r.payment_mode === "upi");
  const unsetRow = modeRows.filter((r) => r.payment_mode !== "cash" && r.payment_mode !== "upi");
  const cashCollection = cashRow?.collection_amount ?? 0;
  const upiCollection = upiRow?.collection_amount ?? 0;
  const cashCount = cashRow?.parcel_count ?? 0;
  const upiCount = upiRow?.parcel_count ?? 0;
  const unsetCollection = unsetRow.reduce((s, r) => s + r.collection_amount, 0);
  const unsetCount = unsetRow.reduce((s, r) => s + r.parcel_count, 0);

  const routeMap = new Map(routeRows.map((r) => [r.destination, r]));
  const fixedRoutes = PARCEL_DESTINATIONS.map((dest) => ({
    destination: dest,
    label: parcelRouteLabel(dest),
    parcelCount: routeMap.get(dest)?.parcel_count ?? 0,
    collection: routeMap.get(dest)?.collection_amount ?? 0,
    legacy: false,
  }));
  const otherRoutes = routeRows
    .filter((r) => !(PARCEL_DESTINATIONS as readonly string[]).includes(r.destination))
    .map((r) => ({
      destination: r.destination,
      label: (r.destination || "Unknown") + " (other route)",
      parcelCount: r.parcel_count,
      collection: r.collection_amount,
      legacy: true,
    }));
  const displayRoutes = [...fixedRoutes, ...otherRoutes];
  const maxCollection = Math.max(1, ...displayRoutes.map((r) => r.collection));

  const scopeLabel =
    period === "all" ? "All time" : period === "day" ? selectedDate : `Today (${today})`;

  function scopeHref(next: { period?: string; date?: string }) {
    const p = new URLSearchParams();
    const per = next.period ?? period;
    if (per === "all") p.set("period", "all");
    else if (per === "day") { p.set("period", "day"); p.set("date", next.date ?? selectedDate); }
    // today is default
    const q = p.toString();
    return q ? `/dashboard?${q}` : "/dashboard";
  }

  function parcelsHrefForRoute(destination?: string) {
    const p = new URLSearchParams();
    if (destination) p.set("q", destination);
    if (activeDate) { p.set("from", activeDate); p.set("to", activeDate); }
    const q = p.toString();
    return q ? `/parcels?${q}` : "/parcels";
  }

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="The private register for Vijay Travels parcels, expenses, and accounting."
      />

      {sp.notice === "admin-only" ? (
        <div role="status" className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <CircleAlertInline />
          <p>Reports &amp; Accounting is limited to the owner. You were returned to the dashboard.</p>
        </div>
      ) : null}

      {/* Scope + summary */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-600">Business summary</p>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">{scopeLabel}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {period === "all" ? "Showing all active parcel collections and expenses." : "Showing collections and expenses for the selected day (archived parcels excluded)."}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={scopeHref({ period: "today" })} className={pillClass(period === "today")}>Today</Link>
            <Link href={scopeHref({ period: "all" })} className={pillClass(period === "all")}>All time</Link>
            <form action="/dashboard" method="get" className="flex items-center gap-2">
              <input type="hidden" name="period" value="day" />
              <label className="sr-only" htmlFor="dash-date">Pick a date</label>
              <input id="dash-date" name="date" type="date" defaultValue={selectedDate}
                className="h-9 rounded-lg border border-slate-300 bg-white px-2 text-sm text-slate-900 shadow-sm outline-none focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20" />
              <button type="submit" className={pillClass(period === "day")}>
                <CalendarDays className="size-3.5" aria-hidden /> View day
              </button>
            </form>
            <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-navy-950 px-3 py-1 text-xs font-medium text-white shadow-sm">
              <ShieldCheck className="size-3.5" aria-hidden />
              {roleLabels[profile.role]}
            </span>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard icon={<Package className="size-5" />} iconColor="bg-blue-50 text-blue-600" label="Total parcels" value={totalParcels} />
        <MetricCard icon={<ReceiptIndianRupee className="size-5" />} iconColor="bg-emerald-50 text-emerald-600" label="Total collection" value={formatInr(totalCollection)} />
        <MetricCard icon={<ReceiptIndianRupee className="size-5" />} iconColor="bg-rose-50 text-rose-600" label="Total expenses" value={formatInr(totalExpenses)} />
        <MetricCard icon={<Route className="size-5" />} iconColor="bg-navy-50 text-navy-800" label="Net profit" value={formatInr(netProfit)} valueClass={netProfit >= 0 ? "text-emerald-700" : "text-rose-700"} />
      </section>

      {/* Route collection */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
              <MapPinned className="size-5" aria-hidden />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-600">By route</p>
              <h2 className="text-base font-semibold text-slate-900">Route collection</h2>
              <p className="mt-0.5 text-sm text-slate-500">Collection per route for {period === "all" ? "all time" : "the selected day"}. Click a route to see its parcels.</p>
            </div>
          </div>
          <div className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{formatInr(totalCollection)}</span> total
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {displayRoutes.map((r) => {
            const pct = Math.max(r.collection > 0 ? 4 : 0, (r.collection / maxCollection) * 100);
            return (
              <Link key={r.destination || r.label} href={parcelsHrefForRoute(r.destination)}
                className="grid gap-2 px-5 py-3 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-600 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)_auto] sm:items-center sm:gap-4">
                <div className="min-w-0">
                  <p className={`truncate text-sm font-medium ${r.legacy ? "text-slate-600" : "text-slate-900"}`}>{r.label}</p>
                  <p className="text-xs text-slate-500">{r.parcelCount} parcel{r.parcelCount === 1 ? "" : "s"}</p>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200/70">
                  <div className={`h-full rounded-full ${r.legacy ? "bg-slate-400" : "bg-navy-700"}`} style={{ width: `${pct}%` }} />
                </div>
                <div className="text-sm font-semibold text-slate-900 sm:w-32 sm:text-right">{formatInr(r.collection)}</div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Cash / UPI collection */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <details className="group">
          <summary className="flex cursor-pointer list-none flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between [&::-webkit-details-marker]:hidden">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <ReceiptIndianRupee className="size-5" aria-hidden />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-700">Money collection</p>
                <h2 className="text-base font-semibold text-slate-900">Cash collection</h2>
                <p className="mt-0.5 text-sm text-slate-500">Click to see Cash and UPI (online) totals separately for {period === "all" ? "all time" : "the selected day"}.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-semibold text-slate-900">{formatInr(totalCollection)}</p>
                <p className="text-xs text-slate-500">Total collection</p>
              </div>
              <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 group-open:bg-slate-100">
                <span className="group-open:hidden">Show breakup</span>
                <span className="hidden group-open:inline">Hide breakup</span>
              </span>
            </div>
          </summary>
          <div className="border-t border-slate-200 px-5 py-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-emerald-900">Cash</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">{cashCount} parcel{cashCount === 1 ? "" : "s"}</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-emerald-900">{formatInr(cashCollection)}</p>
                <p className="mt-1 text-xs text-emerald-700">Cash transactions</p>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-blue-900">UPI / Online</p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-blue-200">{upiCount} parcel{upiCount === 1 ? "" : "s"}</span>
                </div>
                <p className="mt-2 text-2xl font-bold text-blue-900">{formatInr(upiCollection)}</p>
                <p className="mt-1 text-xs text-blue-700">Online transactions</p>
              </div>
            </div>
            {unsetCount > 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Not set for {unsetCount} parcel{unsetCount === 1 ? "" : "s"} ({formatInr(unsetCollection)}). Edit those parcels to choose Cash or UPI.
              </p>
            ) : null}
          </div>
        </details>
      </section>

      {/* Quick actions + access */}
      <div className="grid gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">Quick actions</h2>
            <ArrowRight className="hidden size-5 text-slate-300 sm:block" aria-hidden />
          </div>
          <p className="mt-1 text-sm text-slate-600">Book a parcel, find records by route or day, or log today&rsquo;s costs.</p>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {isAdmin ? <NextStep href="/parcels/new" title="New parcel entry" description="Book a parcel with bill number and route." /> : null}
            <NextStep href={parcelsHrefForRoute()} title="All parcel records" description="Search and filter the parcel register." />
            <NextStep href="/expenses/new" title="Record expense" description="Log today?s costs with category and amount." />
            {isAdmin ? <NextStep href="/reports" title="Reports & accounting" description="Profit summaries and activity history." /> : null}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">Your access</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {isAdmin ? "Owner access: parcels, expenses, reports, and archive controls." : "Operator access: parcels and expenses. Reports stay private to the owner."}
          </p>
          <div className="mt-5 flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-navy-700 shadow-sm ring-1 ring-slate-200">
              {isAdmin ? <ShieldCheck className="size-4" aria-hidden /> : <UserRound className="size-4" aria-hidden />}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-900">{profile.full_name}</p>
              <p className="text-xs text-slate-500">{roleLabels[profile.role]} ? Active</p>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

function MetricCard({ icon, iconColor, label, value, valueClass = "text-slate-900" }: { icon: React.ReactNode; iconColor: string; label: string; value: string | number; valueClass?: string; }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className={`mt-1 text-2xl font-bold ${valueClass}`}>{value}</p>
        </div>
        <div className={`flex size-10 items-center justify-center rounded-xl ${iconColor}`}>{icon}</div>
      </div>
    </section>
  );
}

function NextStep({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <li>
      <Link href={href} className="group flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-navy-600/30 hover:bg-white hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2">
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-900">{title}</span>
          <ArrowRight className="size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-navy-700" aria-hidden />
        </span>
        <span className="mt-1 text-xs leading-5 text-slate-600">{description}</span>
      </Link>
    </li>
  );
}

function pillClass(active: boolean) {
  return `inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 ${
    active ? "bg-navy-950 text-white shadow-sm" : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
  }`;
}

function CircleAlertInline() {
  return (
    <svg className="mt-0.5 size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" /><line x1="12" x2="12" y1="8" y2="12" /><line x1="12" x2="12.01" y1="16" y2="16" />
    </svg>
  );
}
