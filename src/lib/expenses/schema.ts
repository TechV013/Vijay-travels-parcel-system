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

const EXPENSE_NAME_SEPARATOR = " — ";
const CUSTOM_NAME_MAX = 60;

export const expenseFormSchema = z
  .object({
    expense_date: z.preprocess(
      trimText,
      z.iso.date({ error: "Choose a valid expense date." }),
    ),
    category: z.enum(EXPENSE_CATEGORIES, {
      error: "Choose an expense category.",
    }),
    custom_name: z.preprocess(trimText, z.string().max(CUSTOM_NAME_MAX, {
      error: "Keep the expense name to 60 characters or fewer.",
    })),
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
  })
  .superRefine((value, ctx) => {
    if (value.category === "other" && value.custom_name.trim().length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["custom_name"],
        message: "Enter the expense name, for example Tea or Food.",
      });
    }
  });

export type ExpenseFormInput = z.output<typeof expenseFormSchema>;

/** Extracts the required form fields from a FormData instance. */
export function readExpenseForm(formData: FormData) {
  return {
    expense_date: formData.get("expense_date"),
    category: formData.get("category"),
    custom_name: formData.get("custom_name"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    notes: formData.get("notes"),
  };
}

/**
 * Stores the typed "Other" expense name inside the description so no DB column
 * is needed. Format: "Tea — Evening tea at dhaba". Non-other categories store
 * the description unchanged.
 */
export function composeExpenseDescription(
  category: ExpenseCategory,
  customName: string | null | undefined,
  description: string,
): string {
  const desc = description.trim();
  if (category !== "other") return desc;
  const name = (customName ?? "").trim();
  if (!name) return desc;
  if (desc.toLowerCase() === name.toLowerCase()) return name;
  return `${name}${EXPENSE_NAME_SEPARATOR}${desc}`;
}

/**
 * Splits a stored description back into the typed name and the description.
 * Legacy "Other" rows without the separator are returned as description-only so
 * existing records display unchanged.
 */
export function splitExpenseDescription(
  category: ExpenseCategory,
  description: string,
): { customName: string; description: string } {
  if (category !== "other") return { customName: "", description };
  const idx = description.indexOf(EXPENSE_NAME_SEPARATOR);
  if (idx > 0) {
    const name = description.slice(0, idx).trim();
    const rest = description.slice(idx + EXPENSE_NAME_SEPARATOR.length).trim();
    if (name.length > 0 && name.length <= CUSTOM_NAME_MAX && rest.length > 0) {
      return { customName: name, description: rest };
    }
  }
  return { customName: "", description };
}

/** Parses a positive database id from a route param or hidden form field. */
export function parseExpenseId(value: unknown): number | null {
  return parsePositiveId(value);
}
