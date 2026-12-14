import { expenseCategoryLabels } from "@/lib/expenses/schema";
import type { ExpenseCategory } from "@/lib/db/types";

export function ExpenseCategoryBadge({
  category,
}: {
  category: ExpenseCategory;
}) {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-700 ring-1 ring-slate-200">
      {expenseCategoryLabels[category]}
    </span>
  );
}
