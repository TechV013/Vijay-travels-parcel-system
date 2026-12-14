import { EXPENSE_CATEGORIES } from "@/lib/expenses/schema";
import type { ExpenseCategory } from "@/lib/db/types";

export const EXPENSE_REGISTER_PAGE_SIZE = 20;

const MAX_QUERY_LENGTH = 80;
const MAX_PAGE = 1000;

export type ExpenseRegisterView = "active" | "archived" | "all";

export type ExpenseRegisterFilters = {
  q: string;
  category: ExpenseCategory | "all";
  from: string;
  to: string;
  view: ExpenseRegisterView;
  page: number;
};

export type ExpenseSearchParams = Record<
  string,
  string | string[] | undefined
>;

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function firstParam(params: ExpenseSearchParams, key: string): string {
  const value = params[key];

  if (typeof value === "string") {
    return value;
  }

  return Array.isArray(value) ? (value[0] ?? "") : "";
}

function readIsoDate(value: string): string {
  const trimmed = value.trim();
  return isIsoDate(trimmed) ? trimmed : "";
}

function readPage(value: string): number {
  if (!/^[1-9]\d{0,3}$/.test(value)) {
    return 1;
  }

  return Math.min(Number(value), MAX_PAGE);
}

function readCategory(value: string): ExpenseCategory | "all" {
  return EXPENSE_CATEGORIES.includes(value as ExpenseCategory)
    ? (value as ExpenseCategory)
    : "all";
}

export function parseExpenseRegisterFilters(
  params: ExpenseSearchParams,
  isAdmin: boolean,
): ExpenseRegisterFilters {
  const view = firstParam(params, "view");

  return {
    q: firstParam(params, "q").trim().slice(0, MAX_QUERY_LENGTH),
    category: readCategory(firstParam(params, "category")),
    from: readIsoDate(firstParam(params, "from")),
    to: readIsoDate(firstParam(params, "to")),
    // Operators only ever see the active register; the archived view is the
    // owner's. The database still allows an operator to read a known archived
    // record, but the list never surfaces one.
    view: !isAdmin ? "active" : view === "archived" || view === "all" ? view : "active",
    page: readPage(firstParam(params, "page")),
  };
}

export function hasExpenseFilters(filters: ExpenseRegisterFilters): boolean {
  return (
    filters.q.length > 0 ||
    filters.category !== "all" ||
    filters.from.length > 0 ||
    filters.to.length > 0
  );
}

/**
 * Keeps only characters that are safe inside an ILIKE value. The terms are
 * passed as SQL parameters, but stripping query punctuation still keeps
 * wildcard-heavy searches predictable and cheap.
 */
export function expenseSearchTerm(query: string): string {
  return query
    .replace(/[,()"\\%_*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_QUERY_LENGTH);
}

export function buildExpenseRegisterHref(
  filters: ExpenseRegisterFilters,
  page: number = filters.page,
): string {
  const params = new URLSearchParams();

  if (filters.q) {
    params.set("q", filters.q);
  }

  if (filters.category !== "all") {
    params.set("category", filters.category);
  }

  if (filters.from) {
    params.set("from", filters.from);
  }

  if (filters.to) {
    params.set("to", filters.to);
  }

  if (filters.view !== "active") {
    params.set("view", filters.view);
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();
  return query ? `/expenses?${query}` : "/expenses";
}
