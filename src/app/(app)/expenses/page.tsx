import { PageHeader } from "@/components/page-header";
import { ExpenseRegister } from "@/components/expense-register";
import { requireProfile } from "@/lib/auth/dal";
import {
  EXPENSE_REGISTER_PAGE_SIZE,
  expenseSearchTerm,
  parseExpenseRegisterFilters,
  type ExpenseSearchParams,
} from "@/lib/expenses/register";
import { query } from "@/lib/pg";
import type { ExpenseRow } from "@/lib/db/types";

export const metadata = {
  title: "Expenses",
};

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<ExpenseSearchParams>;
}) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const filters = parseExpenseRegisterFilters(await searchParams, isAdmin);
  const searchTerm = expenseSearchTerm(filters.q);

  function buildWhere() {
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

    if (searchTerm) {
      params.push(`%${searchTerm}%`);
      const placeholder = `$${params.length}`;
      conditions.push(
        `(description ILIKE ${placeholder} OR notes ILIKE ${placeholder})`,
      );
    }

    return {
      where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
      params,
    };
  }

  async function loadPage(page: number) {
    const { where, params } = buildWhere();
    const start = (page - 1) * EXPENSE_REGISTER_PAGE_SIZE;

    try {
      const [rows, countRows] = await Promise.all([
        query<ExpenseRow>(
          `SELECT * FROM public.expenses ${where}
            ORDER BY expense_date DESC, id DESC
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, EXPENSE_REGISTER_PAGE_SIZE, start],
        ),
        query<{ count: number }>(
          `SELECT count(*)::int AS count FROM public.expenses ${where}`,
          params,
        ),
      ]);

      return { rows, total: countRows[0]?.count ?? 0 };
    } catch (error) {
      console.error(
        "Unable to load expenses.",
        error instanceof Error ? error.message : error,
      );
      throw new Error("Unable to load expenses.");
    }
  }

  // The filtered total must cover every matching row, not just the visible
  // page.
  async function loadTotalAmount() {
    const { where, params } = buildWhere();

    try {
      const rows = await query<{ amount: number }>(
        `SELECT COALESCE(SUM(amount), 0)::numeric AS amount FROM public.expenses ${where}`,
        params,
      );

      return rows[0]?.amount ?? 0;
    } catch (error) {
      console.error(
        "Unable to calculate the expense total.",
        error instanceof Error ? error.message : error,
      );
      throw new Error("Unable to load expenses.");
    }
  }

  const [firstPage, totalAmount] = await Promise.all([
    loadPage(filters.page),
    loadTotalAmount(),
  ]);

  let rows = firstPage.rows;
  const total = firstPage.total;
  let page = filters.page;
  const lastPage = Math.max(
    1,
    Math.ceil(total / EXPENSE_REGISTER_PAGE_SIZE),
  );

  // A bookmarked page can outlive the rows that filled it. Show the last real
  // page instead of an empty register.
  if (total > 0 && page > lastPage) {
    const lastPageResult = await loadPage(lastPage);
    rows = lastPageResult.rows;
    page = lastPage;
  }

  const effectiveFilters =
    page === filters.page ? filters : { ...filters, page };

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Expenses Management"
        description="Record and review the day-to-day costs deducted from collection. The total follows the filters you apply."
      />

      <ExpenseRegister
        rows={rows}
        total={total}
        totalAmount={totalAmount}
        page={page}
        filters={effectiveFilters}
        isAdmin={isAdmin}
      />
    </>
  );
}
