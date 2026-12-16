import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive } from "lucide-react";

import { ExpenseForm } from "@/components/expense-form";
import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { parseExpenseId, splitExpenseDescription } from "@/lib/expenses/schema";
import { query } from "@/lib/pg";
import type { ExpenseRow } from "@/lib/db/types";

export const metadata = {
  title: "Edit expense",
};

export default async function EditExpensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireProfile();

  const { id } = await params;
  const expenseId = parseExpenseId(id);

  if (!expenseId) {
    notFound();
  }

  const expenseRows = await query<ExpenseRow>(
    "SELECT * FROM public.expenses WHERE id = $1",
    [expenseId],
  );

  if (expenseRows.length === 0) {
    notFound();
  }

  const expense = expenseRows[0];
  const split = splitExpenseDescription(expense.category, expense.description);

  if (expense.archived_at) {
    return (
      <>
        <PageHeader
          eyebrow="Finance"
          title="Expense record"
          description="Archived expenses cannot be edited."
        />

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="flex items-start gap-2">
            <Archive className="mt-0.5 size-4 shrink-0" aria-hidden />
            This expense is archived. Ask the owner to restore it before making
            any changes.
          </p>
          <Link
            href={`/expenses/${expense.id}`}
            className="mt-4 inline-flex h-10 items-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-medium text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
          >
            Back to expense
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Edit expense"
        description="Update the expense details. The creation date never changes."
      />

      <ExpenseForm
        mode="edit"
        expenseId={expense.id}
        defaults={{
          expense_date: expense.expense_date,
          category: expense.category,
          custom_name: split.customName,
          description: split.description,
          amount: expense.amount.toFixed(2),
          notes: expense.notes ?? "",
        }}
      />
    </>
  );
}
