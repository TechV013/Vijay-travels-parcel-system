import { ExpenseRegisterView, expenseSearchTerm } from "@/lib/expenses/register";
import { EXPENSE_CATEGORIES } from "@/lib/expenses/schema";
import type { ExpenseCategory } from "@/lib/db/types";

const MAX_QUERY_LENGTH = 80;
const MAX_PAGE = 1000;

export type ReportsFilters = {
  q: string;
  category: ExpenseCategory | "all";
  from: string;
  to: string;
  view: ExpenseRegisterView;
  page: number;
};

export type ReportsSearchParams = Record<string, string | string[] | undefined>;

function firstParam(params: ReportsSearchParams, key: string): string {
  const value = params[key];
  if (typeof value === "string") {
    return value;
  }
  return Array.isArray(value) ? (value[0] ?? "") : "";
}

function readIsoDate(value: string): string {
  const trimmed = value.trim();
  // reuse the same check used in the expense register
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return "";
  }
  const date = new Date(`${trimmed}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === trimmed ? trimmed : "";
}

function readPage(value: string): number {
  if (!/^[1-9]\d{0,3}$/.test(value)) {
    return 1;
  }
  return Math.min(Number(value), MAX_PAGE);
}

/** Extract the current reports filters from the URL, forcing `view` to `active`
 * for non-admin users — exactly like the expense register. */
export function parseReportsFilters(
  params: ReportsSearchParams,
  isAdmin: boolean,
): ReportsFilters {
  const view = firstParam(params, "view");
  return {
    q: expenseSearchTerm(firstParam(params, "q")).trim().slice(0, MAX_QUERY_LENGTH),
    category: EXPENSE_CATEGORIES.includes(firstParam(params, "category") as ExpenseCategory)
      ? (firstParam(params, "category") as ExpenseCategory)
      : "all",
    from: readIsoDate(firstParam(params, "from")),
    to: readIsoDate(firstParam(params, "to")),
    view: !isAdmin ? "active" : view === "archived" || view === "all" ? view : "active",
    page: readPage(firstParam(params, "page")),
  };
}

/** Reports page stays clean even when a bookmarked page has more entries than
   the current register can fill. */
export function clampPage(total: number, page: number): number {
  const totalPages = Math.max(1, Math.ceil(total / 20));
  return Math.min(page, totalPages);
}
