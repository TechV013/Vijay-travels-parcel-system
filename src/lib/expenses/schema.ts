import { z } from "zod";

import { moneyInput, optionalNotes, trimText } from "@/lib/form";
import { parsePositiveId } from "@/lib/id";
import type { ExpenseCategory } from "@/lib/db/types";

export const EXPENSE_CATEGORIES = [
  "fuel",
  "driver_advance",
  "maintenance",
  "toll_parking",
  "loading_unloading",
  "office",
  "other",
] as const satisfies readonly ExpenseCategory[];

export const expenseCategoryLabels: Record<ExpenseCategory, string> = {
  fuel: "Fuel",
  driver_advance: "Driver advance",
  maintenance: "Maintenance",
  toll_parking: "Toll & parking",
  loading_unloading: "Loading & unloading",
  office: "Office",
  other: "Other",
};

export const expenseFormSchema = z.object({
  expense_date: z.preprocess(
    trimText,
    z.iso.date({ error: "Choose a valid expense date." }),
  ),
  category: z.enum(EXPENSE_CATEGORIES, {
    error: "Choose an expense category.",
  }),
  description: z.preprocess(
    trimText,
    z
      .string({ error: "Enter a description." })
      .min(2, { error: "Enter a description." })
      .max(200, { error: "Keep the description to 200 characters or fewer." }),
  ),
  amount: moneyInput("the amount").refine((value) => value > 0, {
    error: "Enter an amount greater than zero.",
  }),
  notes: optionalNotes(500),
});

export type ExpenseFormInput = z.output<typeof expenseFormSchema>;

/** Extracts the required form fields from a FormData instance. */
export function readExpenseForm(formData: FormData) {
  return {
    expense_date: formData.get("expense_date"),
    category: formData.get("category"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    notes: formData.get("notes"),
  };
}

/** Parses a positive database id from a route param or hidden form field. */
export function parseExpenseId(value: unknown): number | null {
  return parsePositiveId(value);
}
