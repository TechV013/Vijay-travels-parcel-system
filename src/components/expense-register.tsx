import Link from "next/link";
import {
  Archive,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  ReceiptIndianRupee,
  SearchX,
} from "lucide-react";

import { ExpenseCategoryBadge } from "@/components/expense-category-badge";
import { ExpenseRegisterFiltersBar } from "@/components/expense-register-filters";
import { ArchivedBadge } from "@/components/status-badges";
import {
  buildExpenseRegisterHref,
  EXPENSE_REGISTER_PAGE_SIZE,
  hasExpenseFilters,
  type ExpenseRegisterFilters,
} from "@/lib/expenses/register";
import { splitExpenseDescription } from "@/lib/expenses/schema";
import { formatIndiaShortDateOnly, formatInr } from "@/lib/format";
import type { ExpenseRow } from "@/lib/db/types";

export function ExpenseRegister({
  rows,
  total,
  totalAmount,
  page,
  filters,
  isAdmin,
}: {
  rows: ExpenseRow[];
  total: number;
  totalAmount: number;
  page: number;
  filters: ExpenseRegisterFilters;
  isAdmin: boolean;
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(total / EXPENSE_REGISTER_PAGE_SIZE),
  );
  const isFiltered = hasExpenseFilters(filters);
  const scopeLabel =
    filters.view === "archived"
      ? "archived expenses"
      : filters.view === "all"
        ? "expenses"
        : "active expenses";

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl bg-navy-950 px-5 py-6 text-white shadow-sm sm:px-6">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-56 rounded-full bg-brand-500/10 blur-3xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-400">
              Filtered total
            </p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight">
              {formatInr(totalAmount)}
            </p>
            <p className="mt-1.5 text-xs leading-5 text-slate-300">
              {total} {total === 1 ? "expense" : "expenses"} · {scopeLabel}
              {dateScopeLabel(filters) ? ` · ${dateScopeLabel(filters)}` : ""}
            </p>
          </div>

          {filters.view === "archived" ? (
            <Link
              href="/expenses"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white/[0.08] px-4 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/[0.14] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
            >
              <ArrowRight className="size-4" aria-hidden />
              Active register
            </Link>
          ) : (
            <Link
              href="/expenses/new"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-navy-950 shadow-sm transition hover:bg-brand-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy-950"
            >
              <Plus className="size-4" aria-hidden />
              New expense
            </Link>
          )}
        </div>
      </section>

      <ExpenseRegisterFiltersBar filters={filters} isAdmin={isAdmin} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {filters.view === "archived"
                ? "Archived expenses"
                : filters.view === "all"
                  ? "All expenses"
                  : "Active expenses"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {total} {total === 1 ? "expense" : "expenses"}
              {isFiltered ? " matching these filters" : ""}
              {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ""}
            </p>
          </div>

          {filters.view === "archived" ? (
            <Link
              href="/expenses"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <ArrowRight className="size-3.5" aria-hidden />
              Active register
            </Link>
          ) : (
            <Link
              href="/expenses/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy-950 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              <Plus className="size-3.5" aria-hidden />
              New expense
            </Link>
          )}
        </div>

        {rows.length > 0 ? (
          <>
            <div
              aria-hidden
              className="hidden border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 lg:grid lg:grid-cols-[200px_minmax(0,1fr)_150px] lg:gap-4"
            >
              <span>Date and category</span>
              <span>Expense</span>
              <span className="text-right">Amount</span>
            </div>

            <ul role="list" className="divide-y divide-slate-100">
              {rows.map((expense) => (
                <li key={expense.id}>
                  <ExpenseRegisterRow expense={expense} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <RegisterEmptyState
            filters={filters}
            isFiltered={isFiltered}
            isAdmin={isAdmin}
          />
        )}

        <ExpenseRegisterPagination
          filters={filters}
          page={page}
          totalPages={totalPages}
        />
      </section>
    </div>
  );
}

function ExpenseRegisterRow({ expense }: { expense: ExpenseRow }) {
  const { customName, description } = splitExpenseDescription(
    expense.category,
    expense.description,
  );

  return (
    <Link
      href={`/expenses/${expense.id}`}
      className="group block px-4 py-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-600 sm:px-5 lg:grid lg:grid-cols-[200px_minmax(0,1fr)_150px] lg:items-center lg:gap-4"
    >
      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-900">
          {formatIndiaShortDateOnly(expense.expense_date)}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <ExpenseCategoryBadge category={expense.category} />
          {expense.archived_at ? <ArchivedBadge /> : null}
        </div>
        {customName ? (
          <p className="mt-1.5 text-xs font-medium text-slate-700">
            {customName}
          </p>
        ) : null}
      </div>

      <div className="mt-3 min-w-0 lg:mt-0">
        <p className="line-clamp-2 text-sm text-slate-800">{description}</p>
        {expense.notes ? (
          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
            {expense.notes}
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:mt-0 lg:border-0 lg:pt-0 lg:text-right">
        <p className="text-sm font-semibold text-slate-900">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 lg:sr-only">
            Amount{" "}
          </span>
          {formatInr(expense.amount)}
        </p>
        <ChevronRight
          className="size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-navy-600 lg:hidden"
          aria-hidden
        />
      </div>
    </Link>
  );
}

function RegisterEmptyState({
  filters,
  isFiltered,
  isAdmin,
}: {
  filters: ExpenseRegisterFilters;
  isFiltered: boolean;
  isAdmin: boolean;
}) {
  const isArchivedView = filters.view === "archived";
  const Icon = isFiltered ? SearchX : isArchivedView ? Archive : ReceiptIndianRupee;

  const title = isFiltered
    ? "No expenses match these filters"
    : isArchivedView
      ? "No archived expenses"
      : filters.view === "all"
        ? "No expenses yet"
        : "No active expenses";

  const body = isFiltered
    ? "Try a different category, description, or expense date range."
    : isArchivedView
      ? `Archived expenses appear here after ${isAdmin ? "you archive one" : "the owner archives one"}. Nothing is deleted.`
      : filters.view === "all"
        ? "Record the first expense and it will appear here."
        : `New expenses appear here as soon as they are recorded. Archived expenses stay in ${isAdmin ? "your" : "the owner's"} archived view.`;

  const clearHref = buildExpenseRegisterHref(
    {
      ...filters,
      q: "",
      category: "all",
      from: "",
      to: "",
      page: 1,
    },
    1,
  );

  return (
    <div className="px-5 py-12 text-center sm:py-16">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-slate-600">
        {body}
      </p>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {isFiltered ? (
          <Link
            href={clearHref}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        ) : isArchivedView ? (
          <Link
            href="/expenses"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            View active expenses
          </Link>
        ) : (
          <Link
            href="/expenses/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <Plus className="size-4" aria-hidden />
            New expense
          </Link>
        )}
      </div>
    </div>
  );
}

function ExpenseRegisterPagination({
  filters,
  page,
  totalPages,
}: {
  filters: ExpenseRegisterFilters;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const previousHref =
    page > 1 ? buildExpenseRegisterHref(filters, page - 1) : null;
  const nextHref =
    page < totalPages ? buildExpenseRegisterHref(filters, page + 1) : null;

  return (
    <nav
      aria-label="Expense register pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5"
    >
      <p className="text-xs text-slate-500">
        Page {page} of {totalPages} · {EXPENSE_REGISTER_PAGE_SIZE} per page
      </p>

      <div className="flex items-center gap-2">
        {previousHref ? (
          <Link
            href={previousHref}
            rel="prev"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <ChevronLeft className="size-3.5" aria-hidden />
            Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"
          >
            <ChevronLeft className="size-3.5" aria-hidden />
            Previous
          </span>
        )}

        {nextHref ? (
          <Link
            href={nextHref}
            rel="next"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            Next
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"
          >
            Next
            <ChevronRight className="size-3.5" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

function dateScopeLabel(filters: ExpenseRegisterFilters): string {
  if (filters.from && filters.to) {
    return `${formatIndiaShortDateOnly(filters.from)} to ${formatIndiaShortDateOnly(filters.to)}`;
  }

  if (filters.from) {
    return `since ${formatIndiaShortDateOnly(filters.from)}`;
  }

  if (filters.to) {
    return `up to ${formatIndiaShortDateOnly(filters.to)}`;
  }

  return "";
}
