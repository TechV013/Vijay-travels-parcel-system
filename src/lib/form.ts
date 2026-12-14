import { z } from "zod";

/** Collects the first validation message for each field. */
export function fieldErrorsFrom(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>,
): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const issue of issues) {
    const key = issue.path[0];

    if (typeof key === "string" && !errors[key]) {
      errors[key] = issue.message;
    }
  }

  return errors;
}

/** Trims a string before the rest of a schema validates it. */
export function trimText(value: unknown) {
  return typeof value === "string" ? value.trim() : value;
}

/**
 * Amount in INR typed as text: strips Indian grouping commas, the rupee sign,
 * and spaces, then converts to a number. Callers add their own range checks.
 */
export function moneyInput(label: string) {
  return z.preprocess(
    (value) =>
      typeof value === "string" ? value.replace(/[,\s₹]/g, "") : value,
    z
      .string({ error: `Enter ${label}.` })
      .regex(/^\d{1,9}(\.\d{1,2})?$/, {
        error: `Enter ${label} as a number, for example 1200 or 1200.50.`,
      })
      .transform((value) => Number(value)),
  );
}

/** Optional free-text notes: blank becomes `null` instead of an empty string. */
export function optionalNotes(max: number) {
  return z.preprocess(
    (value) => {
      if (typeof value !== "string") {
        return value;
      }

      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    },
    z
      .string()
      .max(max, { error: `Keep notes to ${max} characters or fewer.` })
      .nullable(),
  );
}

/** Required text field with a minimum and maximum length. */
export function requiredText(label: string, max: number) {
  return z.preprocess(
    trimText,
    z
      .string({ error: `Enter ${label}.` })
      .min(2, { error: `Enter ${label}.` })
      .max(max, { error: `Keep ${label} to ${max} characters or fewer.` }),
  );
}
