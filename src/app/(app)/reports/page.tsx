import Link from "next/link";
import {
  ShieldCheck,
  Filter,
  History,
  Plus,
  PackagePlus,
  ReceiptIndianRupee,
} from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { requireAdmin } from "@/lib/auth/dal";
import {
  formatIndiaDateTime,
  formatIndiaShortDateOnly,
  formatInr,
} from "@/lib/format";
import {
  parseReportsFilters,
  clampPage,
  type ReportsSearchParams,
} from "@/lib/reports/filters";
import { computeProfitSummary } from "@/lib/reports/profit";
import { buildExpenseRegisterHref } from "@/lib/expenses/register";
import { expenseSearchTerm } from "@/lib/expenses/register";
import { EXPENSE_CATEGORIES } from "@/lib/expenses/schema";
import { ExpenseRegister } from "@/components/expense-register";
import { query } from "@/lib/pg";
import type { ParcelRow, ExpenseRow, ActivityLogRow } from "@/lib/db/types";

export const metadata = {
  title: "Reports & Accounting",
};

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<ReportsSearchParams>;
}) {
  const profile = await requireAdmin();
  const isAdmin = profile.role === "admin";
  const filters = parseReportsFilters(await searchParams, isAdmin);
  const PAGE_SIZE = 20;

  // ---- Query builders (same filters the previous Supabase client applied) ----
  function parcelWhere() {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.from) {
      params.push(filters.from);
      conditions.push(`booking_date >= $${params.length}`);
    }
    if (filters.to) {
      params.push(filters.to);
      conditions.push(`booking_date <= $${params.length}`);
    }
    if (filters.q) {
      const search = expenseSearchTerm(filters.q);
      if (search) {
        params.push(`%${search}%`);
        const placeholder = `$${params.length}`;
        conditions.push(
          `(${[
            "parcel_number",
            "sender_name",
            "receiver_name",
            "origin",
            "destination",
            "goods_description",
          ]
            .map((column) => `${column} ILIKE ${placeholder}`)
            .join(" OR ")})`,
        );
      }
    }

    return {
      where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
      params,
    };
  }

  async function loadParcels(page: number) {
    const { where, params } = parcelWhere();
    const offset = (page - 1) * PAGE_SIZE;

    const rows = await query<ParcelRow>(
      `SELECT * FROM public.parcels ${where}
        ORDER BY booking_date DESC, id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset],
    );
    const countRows = await query<{ count: number }>(
      `SELECT count(*)::int AS count FROM public.parcels ${where}`,
      params,
    );

    return { rows, total: countRows[0]?.count ?? 0 };
  }

  function expenseWhere() {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.view === "active") {
      conditions.push("archived_at IS NULL");
    } else if (filters.view === "archived") {
      conditions.push("archived_at IS NOT NULL");
    }
    if (filters.category !== "all") {
      params.push(filters.category);
      conditions.push(`category = $${params.length}`);
    }
    if (filters.from) {
      params.push(filters.from);
      conditions.push(`expense_date >= $${params.length}`);
    }
    if (filters.to) {
      params.push(filters.to);
      conditions.push(`expense_date <= $${params.length}`);
    }
    if (filters.q) {
      const search = expenseSearchTerm(filters.q);
      if (search) {
        params.push(`%${search}%`);
        const placeholder = `$${params.length}`;
        conditions.push(
          `(description ILIKE ${placeholder} OR notes ILIKE ${placeholder})`,
        );
      }
    }

    return {
      where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
      params,
    };
  }

  async function loadAllExpenses() {
    const { where, params } = expenseWhere();

    return query<ExpenseRow>(
      `SELECT * FROM public.expenses ${where}
        ORDER BY expense_date DESC, id DESC`,
      params,
    );
  }

  async function loadExpensePage(page: number) {
    const { where, params } = expenseWhere();
    const offset = (page - 1) * PAGE_SIZE;

    return query<ExpenseRow>(
      `SELECT * FROM public.expenses ${where}
        ORDER BY expense_date DESC, id DESC
        LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset],
    );
  }

  // ---- 1. Load parcels for this date range (newest first) ----
  let parcels: ParcelRow[] = [];
  let total = 0;
  try {
    const result = await loadParcels(filters.page);
    parcels = result.rows;
    total = result.total;
  } catch (error) {
    console.error(
      "Unable to load parcels for reports.",
      error instanceof Error ? error.message : error,
    );
    throw new Error("Unable to load parcels.");
  }

  // ---- 2. Load expenses for the same date range ----
  let expenses: ExpenseRow[] = [];
  try {
    expenses = await loadAllExpenses();
  } catch (error) {
    console.error(
      "Unable to load expenses for reports.",
      error instanceof Error ? error.message : error,
    );
    throw new Error("Unable to load expenses.");
  }

  // ---- 3. Compute profit ----
  const profit = computeProfitSummary(parcels, expenses);

  // ---- 4. Activity log (admin only) ----
  let activity: ActivityLogRow[] = [];
  if (isAdmin) {
    try {
      activity = await query<ActivityLogRow>(
        `SELECT * FROM public.activity_log
          ORDER BY created_at DESC
          LIMIT 20`,
      );
    } catch (error) {
      console.error(
        "Unable to load activity.",
        error instanceof Error ? error.message : error,
      );
    }
  }

  // ---- 5. Pagination state ----
  const totalExpenses = expenses.length;
  const safePage = clampPage(total, filters.page);
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // Re-apply with clamped page if needed
  let displayedParcels = parcels;
  if (safePage !== filters.page) {
    try {
      displayedParcels = (await loadParcels(safePage)).rows;
    } catch (error) {
      console.error(
        "Unable to load the reports parcel page.",
        error instanceof Error ? error.message : error,
      );
    }
  }

  const safeExpenseCount = clampPage(totalExpenses, filters.page);
  let displayedExpenses = expenses;
  if (safeExpenseCount !== filters.page) {
    try {
      displayedExpenses = await loadExpensePage(safeExpenseCount);
    } catch (error) {
      console.error(
        "Unable to load the reports expense page.",
        error instanceof Error ? error.message : error,
      );
    }
  }

  return (
    <>

      <PageHeader
        eyebrow="Administration"
        title="Reports & Accounting"
        description="Owner-only financial reporting and activity history."
      />

      {/* ── Filter bar ── */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm mb-6">
        <form action="/reports" method="get" className="grid gap-4 sm:grid-cols-6">
          <div>
            <label className="block text-sm font-medium text-slate-600">
              Search
            </label>
            <div className="relative mt-1.5">
              <i className="lucide-search size-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 aria-hidden" />
              <input
                type="search"
                name="q"
                defaultValue={filters.q}
                maxLength={80}
                autoComplete="off"
                enterKeyHint="search"
                placeholder="Parcel number, sender, receiver, route, description, notes"
                className="block w-full rounded-xl border bg-gray-50 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20"
                aria-describedby="q-hint"
              />
              <p id="q-hint" className="mt-1.5 text-xs text-slate-500">
                Matches parcel number, sender, receiver, route, description or notes.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600">
              Category
            </label>
            <select
              name="category"
              defaultValue={filters.category}
              className="block w-full rounded-xl border bg-gray-50 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20"
            >
              <option value="all">All categories</option>
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "fuel"
                    ? "Fuel"
                    : cat === "driver_advance"
                      ? "Driver advance"
                      : cat === "maintenance"
                        ? "Maintenance"
                        : cat === "toll_parking"
                          ? "Toll & parking"
                          : cat === "loading_unloading"
                            ? "Loading & unloading"
                            : "Office"}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600">
              From date
            </label>
            <input
              type="date"
              name="from"
              defaultValue={filters.from}
              className="block w-full rounded-xl border bg-gray-50 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600">
              To date
            </label>
            <input
              type="date"
              name="to"
              defaultValue={filters.to}
              className="block w-full rounded-xl border bg-gray-50 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20"
            />
          </div>

          {isAdmin ? (
            <div>
              <label className="block text-sm font-medium text-slate-600">
                View
              </label>
              <select
                name="view"
                defaultValue={filters.view}
                className="block w-full rounded-xl border bg-gray-50 px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20"
              >
                <option value="active">Active expenses</option>
                <option value="archived">Archived</option>
                <option value="all">Active and archived</option>
              </select>
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <button type="submit" className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2">
              <Filter className="size-4" aria-hidden /> Apply filters
            </button>
          </div>
        </form>
      </section>

      {/* ── Summary cards ── */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card totalCollection={profit.totalCollection} title="Total Collection" inr={formatInr(profit.totalCollection)} />
        <Card totalDriverPayable={profit.totalDriverPayable} title="Driver Payable" inr={formatInr(profit.totalDriverPayable)} />
        <Card totalExpenses={profit.totalExpenses} title="Total Expenses" inr={formatInr(profit.totalExpenses)} />
        <Card netProfit={profit.netProfit} title="Net Profit" inr={formatInr(profit.netProfit)} />
      </section>

      {/* ── Parcels register ── */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Parcels ({total ?? 0} total)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {filters.from && filters.to
                ? `Booking date ${formatIndiaShortDateOnly(filters.from)} to ${formatIndiaShortDateOnly(filters.to)}`
                : ""}
            </p>
          </div>

          {isAdmin ? (
            <div className="flex items-center gap-2">
              <Link
                href={buildExpenseRegisterHref(
                  {
                    q: filters.q,
                    category: filters.category,
                    from: filters.from,
                    to: filters.to,
                    view: filters.view,
                    page: 1,
                  },
                  1,
                )}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
              >
                <Plus className="size-3.5" aria-hidden /> New
              </Link>
              <span className="text-xs text-slate-500">·</span>
              <Link
                href="/parcels/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy-950 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
              >
                <PackagePlus className="size-3.5" aria-hidden /> Entry
              </Link>
            </div>
          ) : null}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-slate-100">
            <thead>
              <tr className="text-xs text-slate-500 uppercase tracking-[0.1em]">
                <th className="text-left py-3 px-4">Parcel</th>
                <th className="text-left py-3 px-4">Route</th>
                <th className="text-right py-3 px-4">Collection</th>
                <th className="text-right py-3 px-4">Driver</th>
                <th className="text-right py-3 px-4">Date</th>
              </tr>
            </thead>
            <tbody>
              {displayedParcels?.map((p) => (
                <tr key={p.id} className="text-sm text-slate-800">
                  <td className="py-3 px-4"><Link href={`/parcels/${p.id}`} className="underline underline-offset-2 hover:text-navy-700">{p.parcel_number ?? p.id}</Link></td>
                  <td className="py-3 px-4">{p.origin ?? ""} → {p.destination ?? ""}</td>
                  <td className="py-3 px-4">{formatInr(p.collection_amount ?? 0)}</td>
                  <td className="py-3 px-4">{formatInr(p.driver_payable ?? 0)}</td>
                  <td className="py-3 px-4">{formatIndiaShortDateOnly(p.booking_date ?? "")}</td>
                </tr>
              )) || (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">No parcels match the filters</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {total > 20 ? (
          <nav
            aria-label="Reports pages"
            className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5"
          >
            <p className="text-xs text-slate-500">
              Page{" "}
              <span className="font-medium" id="report-page">
                {safePage}
              </span>{" "}
              of{" "}
              <span className="font-medium" id="report-total">
                {lastPage}
              </span>{" "}
              · 20 per page
            </p>
            <div className="flex items-center gap-2">
              <Link
                href={buildExpenseRegisterHref(
                  {
                    q: filters.q,
                    category: filters.category,
                    from: filters.from,
                    to: filters.to,
                    view: filters.view,
                    page: safePage > 1 ? safePage - 1 : 1,
                  },
                  safePage > 1 ? safePage - 1 : 1,
                )}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
                rel="prev"
              >
                <i className="lucide-chevron-left size-3.5" aria-hidden /> Previous
              </Link>

              <Link
                href={buildExpenseRegisterHref(
                  {
                    q: filters.q,
                    category: filters.category,
                    from: filters.from,
                    to: filters.to,
                    view: filters.view,
                    page: Math.min(safePage + 1, lastPage),
                  },
                  Math.min(safePage + 1, lastPage),
                )}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
                rel="next"
              >
                Next <i className="lucide-chevron-right size-3.5" aria-hidden />
              </Link>
            </div>
          </nav>
        ) : null}
      </section>

      {/* ── Expenses register ── */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Expenses ({totalExpenses ?? 0} total)
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {filters.q && `Search: "${filters.q}"`}
            </p>
          </div>

          {isAdmin ? (
            <div className="flex items-center gap-2">
              <Link
                href="/expenses/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy-950 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
              >
                <ReceiptIndianRupee className="size-3.5" aria-hidden /> New
              </Link>
            </div>
          ) : null}
        </div>

        <ExpenseRegister
          rows={displayedExpenses}
          total={totalExpenses ?? 0}
          totalAmount={(expenses ?? []).reduce((s, e) => s + e.amount, 0)}
          page={safeExpenseCount}
          filters={filters}
          isAdmin={isAdmin}
        />
      </section>

      {/* ── Activity history ── */}
      {isAdmin ? (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
            <h2 className="text-sm font-semibold text-slate-900">
              <History className="size-4 text-navy-600" aria-hidden />
              Activity history
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy-700 ring-1 ring-slate-200">
              <ShieldCheck className="size-3" aria-hidden /> Owner only
            </span>
          </div>

          {activity.length > 0 ? (
            <ol className="space-y-4 px-5 py-5 text-sm text-slate-800">
              {activity.map((entry) => (
                <li key={entry.id} className="flex gap-3">
                  <span
                    aria-hidden
                    className={`mt-1.5 size-2 shrink-0 rounded-full ${entry.action === "parcel.created" ? "bg-emerald-500" : entry.action === "expense.created" || entry.action === "expense.restored" ? "bg-emerald-500" : entry.action === "parcel.archived" || entry.action === "expense.archived" ? "bg-amber-500" : "bg-navy-600"}`}
                  />
                  <div className="min-w-0">
                    <p className="text-sm leading-5">{entry.summary}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {(entry.actor_id ? "Owner" : null) ?? "System"} ·{" "}
                      {formatIndiaDateTime(entry.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="px-5 py-5 text-sm text-slate-500">No activity recorded yet.</p>
          )}
        </section>
      ) : null}

      {/* ── CSV export notice ── */}
      {isAdmin ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-navy-950/[0.03] px-4 py-4 text-sm text-slate-600">
          <p className="font-medium">CSV export</p>
          <p className="mt-1">
            Coming in a future sub-phase. Activity data and register rows can be
            exported with SQL against the Neon database or by connecting a BI
            tool.
          </p>
        </section>
      ) : null}

    </>
  );
}

interface CardProps {
  totalCollection?: number;
  totalDriverPayable?: number;
  totalExpenses?: number;
  netProfit?: number;
  title: string;
  inr: string;
}

function Card({ title, inr, totalCollection, totalDriverPayable, totalExpenses, netProfit }: CardProps) {
  const LabelMap: Record<string, string> = {
    totalCollection: "Collection",
    totalDriverPayable: "Driver Payable",
    totalExpenses: "Expenses",
    netProfit: "Net Profit",
  };

  const val = totalCollection ?? totalDriverPayable ?? totalExpenses ?? netProfit ?? 0;
  const sign = val < 0 ? "text-red-600" : "text-slate-900";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm text-right">
      <p className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500">{LabelMap[title]}</p>
      <p className={`mt-1 font-semibold text-2xl ${sign}`}>{inr}</p>
    </div>
  );
}

