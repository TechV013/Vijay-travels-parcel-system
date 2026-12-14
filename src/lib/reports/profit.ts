import type { ExpenseRow } from "@/lib/db/types";
import type { ParcelRow } from "@/lib/db/types";

/**
 * Revenue collected (parcels)
 * Driver payables (parcels)
 * Expenses (expenses register)
 * Net profit = totalCollection - totalDriverPayable - totalExpenses
 */
export interface ProfitSummary {
  totalCollection: number;
  totalDriverPayable: number;
  totalExpenses: number;
  netProfit: number;
}

/** Sum a number field safely; missing/undefined → 0 */
export function safeSum(values: (number | null | undefined)[]): number {
  let s = 0;
  for (const v of values) {
    if (v != null && !Number.isNaN(v)) s += v;
  }
  return s;
}

/** Profit summary from a parcels list and an expenses register view. */
export function computeProfitSummary(
  parcels: ParcelRow[],
  expensesRows: ExpenseRow[],
): ProfitSummary {
  const totalCollection = safeSum(parcels.map((p) => p.collection_amount));
  const totalDriverPayable = safeSum(parcels.map((p) => p.driver_payable));
  const totalExpenses = safeSum(expensesRows.map((e) => e.amount));

  return {
    totalCollection,
    totalDriverPayable,
    totalExpenses,
    netProfit: totalCollection - totalDriverPayable - totalExpenses,
  };
}
