import Link from "next/link";

import {
  ArrowRight,
  Box,
  CircleAlert,
  Package,
  ReceiptIndianRupee,
  ShieldCheck,
  Truck,
  UserRound,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { formatInr, todayInIndia } from "@/lib/format";
import { roleLabels } from "@/lib/navigation";
import { query } from "@/lib/pg";

export const metadata = {
  title: "Dashboard",
};

interface MetricCardProps {
  icon: React.ReactNode;
  iconColor: string;
  label: string;
  value: string | number;
  formatAsCurrency?: boolean;
}

function MetricCard({
  icon,
  iconColor,
  label,
  value,
  formatAsCurrency = false,
}: MetricCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-600">{label}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatAsCurrency ? formatInr(value as number) : value}
          </p>
        </div>
        <div className={`size-10 rounded-xl flex items-center justify-center ${iconColor}`}>
          {icon}
        </div>
      </div>
    </section>
  );
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const profile = await requireProfile();
  const { notice } = await searchParams;
  const isAdmin = profile.role === "admin";
  const today = todayInIndia();

  // ---- Live aggregates from parcels and expenses ----
  let parcelList: { collection_amount: number; driver_payable: number }[];
  let expenseList: { amount: number }[];

  try {
    [parcelList, expenseList] = await Promise.all([
      query<{ collection_amount: number; driver_payable: number }>(
        "SELECT collection_amount, driver_payable FROM public.parcels",
      ),
      query<{ amount: number }>("SELECT amount FROM public.expenses"),
    ]);
  } catch (error) {
    console.error(
      "Unable to load dashboard aggregates.",
      error instanceof Error ? error.message : error,
    );
    throw new Error("Unable to load dashboard totals.");
  }

  const totalParcels = parcelList.length;
  const totalBoxes = parcelList.length; // no dedicated box field yet; mirrors parcel count
  const totalCollection = parcelList.reduce(
    (s, p) => s + Number(p.collection_amount ?? 0),
    0,
  );
  const totalDriverPayable = parcelList.reduce(
    (s, p) => s + Number(p.driver_payable ?? 0),
    0,
  );
  const totalExpenses = expenseList.reduce(
    (s, e) => s + Number(e.amount ?? 0),
    0,
  );
  const grossProfit = totalCollection - totalDriverPayable;
  const netProfit = grossProfit - totalExpenses;

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title="Dashboard"
        description="The private register for Vijay Travels parcels, expenses, and accounting."
      />

      {notice === "admin-only" ? (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            Reports &amp; Accounting is limited to the owner. You were returned
            to the dashboard.
          </p>
        </div>
      ) : null}

      {/* ── Today's Business Summary header ── */}
      <section className="mb-6 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-navy-600">
            Today&rsquo;s Business Summary
          </p>
          <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
            {today} (Today)
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-navy-950 px-3 py-1 text-xs font-medium text-white shadow-sm">
          <ShieldCheck className="size-3.5" aria-hidden />
          {roleLabels[profile.role]}
        </div>
      </section>

      {/* ── Metric cards row 1 ── */}
      <section className="mb-4 grid gap-4 sm:grid-cols-3 lg:grid-cols-3">
        <MetricCard
          icon={<Package className="size-5" />}
          iconColor="bg-blue-50 text-blue-600"
          label="Total Parcels"
          value={totalParcels}
        />
        <MetricCard
          icon={<Box className="size-5" />}
          iconColor="bg-purple-50 text-purple-600"
          label="Total Boxes"
          value={totalBoxes}
        />
        <MetricCard
          icon={<ReceiptIndianRupee className="size-5" />}
          iconColor="bg-emerald-50 text-emerald-600"
          label="Total Collection"
          value={totalCollection}
          formatAsCurrency
        />
      </section>

      {/* ── Metric cards row 2 ── */}
      <section className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-3">
        <MetricCard
          icon={<Truck className="size-5" />}
          iconColor="bg-orange-50 text-orange-600"
          label="Driver Payment"
          value={totalDriverPayable}
          formatAsCurrency
        />
        <MetricCard
          icon={<Package className="size-5" />}
          iconColor="bg-indigo-50 text-indigo-600"
          label="Gross Profit"
          value={grossProfit}
          formatAsCurrency
        />
        <MetricCard
          icon={<ReceiptIndianRupee className="size-5" />}
          iconColor="bg-rose-50 text-rose-600"
          label="Other Expenses"
          value={totalExpenses}
          formatAsCurrency
        />
      </section>

      {/* ── Net Profit (Final Saving) full-width card ── */}
      <section className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-emerald-700 uppercase tracking-[0.1em]">
              Net Profit (Final Saving)
            </p>
            <p className="mt-1 text-3xl font-bold text-emerald-900">
              {formatInr(netProfit)}
            </p>
          </div>
          <div className="flex size-16 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
            <Box className="size-7" aria-hidden />
          </div>
        </div>
      </section>

      {/* ── Quick access shortcuts ── */}
      <div className="mb-6 grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-3">
          <h2 className="text-base font-semibold tracking-tight text-slate-900">
            Your access
          </h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            {isAdmin
              ? "As the owner, you can open every screen, including reports and accounting."
              : "As an operator, you can work with parcels and expenses. Financial reports stay private to the owner."}
          </p>

          <div className="mt-5 flex items-start gap-3 rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white text-navy-700 shadow-sm ring-1 ring-slate-200">
              {isAdmin ? (
                <ShieldCheck className="size-4" aria-hidden />
              ) : (
                <UserRound className="size-4" aria-hidden />
              )}
            </span>
            <div>
              <p className="text-sm font-medium text-slate-900">
                {profile.full_name}
              </p>
              <p className="text-xs text-slate-500">
                {roleLabels[profile.role]} · Active
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:col-span-2">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold tracking-tight text-slate-900">
              Quick actions
            </h2>
            <ArrowRight className="hidden size-5 text-slate-300 sm:block" aria-hidden />
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Book a parcel, find any record, or log today&rsquo;s costs.
          </p>

          <ul className="mt-5 grid gap-3">
            <NextStep
              href="/parcels/new"
              title="New parcel entry"
              description="Book a parcel with sender, receiver, route, and amounts."
            />
            <NextStep
              href="/parcels"
              title="All parcel records"
              description="Search and filter the parcel register."
            />
            <NextStep
              href="/expenses/new"
              title="Record expense"
              description="Log today&rsquo;s costs with category and amount."
            />
            {isAdmin ? (
              <NextStep
                href="/reports"
                title="Reports & accounting"
                description="Profit summaries and activity history."
              />
            ) : null}
          </ul>
        </section>
      </div>
    </>
  );
}

function NextStep({
  href,
  title,
  description,
}: {
  href: string;
  title: string;
  description: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="group flex h-full flex-col rounded-xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-navy-600/30 hover:bg-white hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-900">{title}</span>
          <ArrowRight
            className="size-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-navy-700"
            aria-hidden
          />
        </span>
        <span className="mt-1 text-xs leading-5 text-slate-600">
          {description}
        </span>
      </Link>
    </li>
  );
}
