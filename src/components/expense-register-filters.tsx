import Link from "next/link";
import { Filter, Search, X } from "lucide-react";

import { expenseCategoryLabels, EXPENSE_CATEGORIES } from "@/lib/expenses/schema";
import {
  buildExpenseRegisterHref,
  hasExpenseFilters,
  type ExpenseRegisterFilters,
} from "@/lib/expenses/register";

const labelClass = "block text-xs font-medium text-slate-600";

const fieldBase =
  "block h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20";

const fieldClass = `mt-1.5 ${fieldBase}`;

export function ExpenseRegisterFiltersBar({
  filters,
  isAdmin,
}: {
  filters: ExpenseRegisterFilters;
  isAdmin: boolean;
}) {
  const isFiltered = hasExpenseFilters(filters);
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
    <form
      action="/expenses"
      method="get"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2">
          <label htmlFor="expense-search" className={labelClass}>
            Search
          </label>
          <div className="relative mt-1.5">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              aria-hidden
            />
            <input
              id="expense-search"
              name="q"
              type="search"
              defaultValue={filters.q}
              maxLength={80}
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Description or notes"
              aria-describedby="expense-search-hint"
              className={`${fieldBase} pl-9`}
            />
          </div>
          <p
            id="expense-search-hint"
            className="mt-1.5 text-[11px] leading-4 text-slate-500"
          >
            Matches the expense description or notes.
          </p>
        </div>

        <div>
          <label htmlFor="expense-category" className={labelClass}>
            Category
          </label>
          <select
            id="expense-category"
            name="category"
            defaultValue={filters.category}
            className={fieldClass}
          >
            <option value="all">All categories</option>
            {EXPENSE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {expenseCategoryLabels[category]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="expense-from" className={labelClass}>
            From date
          </label>
          <input
            id="expense-from"
            name="from"
            type="date"
            defaultValue={filters.from}
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="expense-to" className={labelClass}>
            To date
          </label>
          <input
            id="expense-to"
            name="to"
            type="date"
            defaultValue={filters.to}
            className={fieldClass}
          />
        </div>

        {isAdmin ? (
          <div>
            <label htmlFor="expense-view" className={labelClass}>
              Records
            </label>
            <select
              id="expense-view"
              name="view"
              defaultValue={filters.view}
              className={fieldClass}
            >
              <option value="active">Active expenses</option>
              <option value="archived">Archived</option>
              <option value="all">Active and archived</option>
            </select>
          </div>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
        >
          <Filter className="size-4" aria-hidden />
          Apply filters
        </button>

        {isFiltered ? (
          <Link
            href={clearHref}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <X className="size-4" aria-hidden />
            Clear
          </Link>
        ) : null}

        {!isAdmin ? (
          <p className="text-xs text-slate-500 sm:ml-auto">
            Archived expenses are visible to the owner.
          </p>
        ) : null}
      </div>
    </form>
  );
}
