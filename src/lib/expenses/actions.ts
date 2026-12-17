"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin, requireProfile } from "@/lib/auth/dal";
import {
  composeExpenseDescription,
  expenseFormSchema,
  parseExpenseId,
  readExpenseForm,
} from "@/lib/expenses/schema";
import { fieldErrorsFrom } from "@/lib/form";
import { withActor } from "@/lib/pg";

export type ExpenseFormState =
  | {
      status: "error";
      message: string;
      fieldErrors: Record<string, string>;
    }
  | undefined;

export type ExpenseActionState = { error: string } | undefined;

function formFailure(
  message: string,
  fieldErrors: Record<string, string> = {},
): ExpenseFormState {
  return { status: "error", message, fieldErrors };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function createExpenseAction(
  _previousState: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const profile = await requireProfile();

  const parsed = expenseFormSchema.safeParse(readExpenseForm(formData));

  if (!parsed.success) {
    return formFailure(
      "Check the highlighted fields and try again.",
      fieldErrorsFrom(parsed.error.issues),
    );
  }

  const data = parsed.data;
  const description = composeExpenseDescription(
    data.category,
    data.custom_name,
    data.description,
  );
  let expenseId: number | undefined;

  try {
    const rows = await withActor(profile.id, (run) =>
      run<{ id: number }>(
        `INSERT INTO public.expenses (
           expense_date, category, description, amount, notes,
           created_by, updated_by
         ) VALUES ($1, $2, $3, $4, $5, $6, $6)
         RETURNING id`,
        [
          data.expense_date,
          data.category,
          description,
          data.amount,
          data.notes,
          profile.id,
        ],
      ),
    );

    expenseId = rows[0]?.id;
  } catch (error) {
    console.error("Unable to record the expense.", errorMessage(error));
    return formFailure("The expense could not be saved. Please try again.");
  }

  if (!expenseId) {
    return formFailure("The expense could not be saved. Please try again.");
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  redirect(`/expenses/${expenseId}?created=1`);
}

export async function updateExpenseAction(
  _previousState: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const profile = await requireProfile();

  const expenseId = parseExpenseId(formData.get("id"));

  if (!expenseId) {
    return formFailure("This expense could not be found.");
  }

  const parsed = expenseFormSchema.safeParse(readExpenseForm(formData));

  if (!parsed.success) {
    return formFailure(
      "Check the highlighted fields and try again.",
      fieldErrorsFrom(parsed.error.issues),
    );
  }

  const data = parsed.data;
  const description = composeExpenseDescription(
    data.category,
    data.custom_name,
    data.description,
  );

  try {
    const existing = await withActor(profile.id, (run) =>
      run<{ id: number; archived_at: string | null }>(
        "SELECT id, archived_at FROM public.expenses WHERE id = $1",
        [expenseId],
      ),
    );

    if (existing.length === 0) {
      return formFailure("This expense could not be found.");
    }

    if (existing[0].archived_at) {
      return formFailure(
        "This expense is archived. Ask the owner to restore it before editing.",
      );
    }

    await withActor(profile.id, (run) =>
      run(
        `UPDATE public.expenses SET
           expense_date = $1,
           category = $2,
           description = $3,
           amount = $4,
           notes = $5,
           updated_by = $6
         WHERE id = $7`,
        [
          data.expense_date,
          data.category,
          description,
          data.amount,
          data.notes,
          profile.id,
          expenseId,
        ],
      ),
    );
  } catch (error) {
    console.error("Unable to update the expense.", errorMessage(error));
    return formFailure("The changes could not be saved. Please try again.");
  }

  revalidatePath(`/expenses/${expenseId}`);
  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  redirect(`/expenses/${expenseId}?updated=1`);
}

export async function archiveExpenseAction(
  _previousState: ExpenseActionState,
  formData: FormData,
): Promise<ExpenseActionState> {
  return setExpenseArchived(formData, true);
}

export async function restoreExpenseAction(
  _previousState: ExpenseActionState,
  formData: FormData,
): Promise<ExpenseActionState> {
  return setExpenseArchived(formData, false);
}

export async function deleteExpenseAction(
  _previousState: ExpenseActionState,
  formData: FormData,
): Promise<ExpenseActionState> {
  const profile = await requireAdmin();
  const expenseId = parseExpenseId(formData.get("id"));

  if (!expenseId) {
    return { error: "This expense could not be found." };
  }

  try {
    await withActor(profile.id, (run) =>
      run(`DELETE FROM public.expenses WHERE id = $1`, [expenseId]),
    );
  } catch (error) {
    console.error("Unable to delete the expense.", errorMessage(error));
    return { error: "The expense could not be deleted. Please try again." };
  }

  revalidatePath("/expenses");
  revalidatePath("/dashboard");
  redirect("/expenses?deleted=1");
}

/**
 * Single place for archive state changes. `requireAdmin` runs here, not only
 * in the UI, and the database trigger enforces the same rule again.
 */
async function setExpenseArchived(
  formData: FormData,
  archived: boolean,
): Promise<ExpenseActionState> {
  const profile = await requireAdmin();
  const expenseId = parseExpenseId(formData.get("id"));

  if (!expenseId) {
    return { error: "This expense could not be found." };
  }

  let rows: { id: number }[];

  try {
    rows = await withActor(profile.id, (run) =>
      run<{ id: number }>(
        archived
          ? `UPDATE public.expenses
                SET archived_at = now(), archived_by = $1, updated_by = $1
              WHERE id = $2
              RETURNING id`
          : `UPDATE public.expenses
                SET archived_at = NULL, archived_by = NULL, updated_by = $1
              WHERE id = $2
              RETURNING id`,
        [profile.id, expenseId],
      ),
    );
  } catch (error) {
    console.error(
      "Unable to change the expense archive state.",
      errorMessage(error),
    );
    return {
      error: archived
        ? "The expense could not be archived. Please try again."
        : "The expense could not be restored. Please try again.",
    };
  }

  if (rows.length === 0) {
    return { error: "This expense could not be found." };
  }

  revalidatePath(`/expenses/${expenseId}`);
  revalidatePath("/expenses");
  revalidatePath("/dashboard");

  return undefined;
}
