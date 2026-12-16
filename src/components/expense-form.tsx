"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useState,
  type ChangeEvent,
} from "react";
import {
  CalendarDays,
  ChevronDown,
  CircleAlert,
  IndianRupee,
  LoaderCircle,
  ReceiptIndianRupee,
  Save,
  StickyNote,
  Tag,
} from "lucide-react";

import { cn } from "@/lib/cn";
import {
  createExpenseAction,
  updateExpenseAction,
  type ExpenseFormState,
} from "@/lib/expenses/actions";
import {
  EXPENSE_CATEGORIES,
  expenseCategoryLabels,
} from "@/lib/expenses/schema";
import { formatIndiaDateOnly, formatInr } from "@/lib/format";
import type { ExpenseCategory } from "@/lib/db/types";

export type ExpenseFormDefaults = {
  expense_date: string;
  category: ExpenseCategory;
  custom_name: string;
  description: string;
  amount: string;
  notes: string;
};

const inputClass = (hasError: boolean) =>
  cn(
    "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4",
    hasError
      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
      : "border-slate-200 focus:border-navy-600 focus:ring-navy-600/10",
  );

export function ExpenseForm({
  mode,
  expenseId,
  defaults,
}: {
  mode: "create" | "edit";
  expenseId?: number;
  defaults: ExpenseFormDefaults;
}) {
  const [state, formAction, pending] = useActionState<
    ExpenseFormState,
    FormData
  >(mode === "create" ? createExpenseAction : updateExpenseAction, undefined);
  // Kept controlled so the live summary stays in sync and the values remain
  // available if the Server Action returns validation errors.
  const [values, setValues] = useState<ExpenseFormDefaults>(defaults);
  const errors = state?.status === "error" ? state.fieldErrors : {};
  const isEdit = mode === "edit";

  function setField<K extends keyof ExpenseFormDefaults>(
    key: K,
    value: ExpenseFormDefaults[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const key = event.target.name as keyof ExpenseFormDefaults;
    setField(key, event.target.value);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // Dispatch manually instead of using a form action: React resets an
        // action form as soon as it is submitted, which would wipe the fields
        // when validation fails.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      {expenseId ? <input type="hidden" name="id" value={expenseId} /> : null}

      {state?.status === "error" ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>{state.message}</p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-950 text-brand-400">
              <ReceiptIndianRupee className="size-4" aria-hidden />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Expense details
              </h2>
              <p className="mt-0.5 text-xs leading-5 text-slate-500">
                Date, category, and amount for this cost.
              </p>
            </div>
          </div>

          <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="expense_date"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Expense date
                <span className="ml-0.5 text-red-600" aria-hidden>
                  *
                </span>
              </label>
              <input
                id="expense_date"
                name="expense_date"
                type="date"
                value={values.expense_date}
                onChange={onInputChange}
                required
                aria-invalid={errors.expense_date ? true : undefined}
                aria-describedby={
                  errors.expense_date ? "expense_date-error" : "expense_date-hint"
                }
                className={inputClass(Boolean(errors.expense_date))}
              />
              {errors.expense_date ? (
                <FieldError
                  id="expense_date-error"
                  message={errors.expense_date}
                />
              ) : (
                <p
                  id="expense_date-hint"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  Business date in India Standard Time.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="category"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Category
                <span className="ml-0.5 text-red-600" aria-hidden>
                  *
                </span>
              </label>
              <div className="relative">
                <select
                  id="category"
                  name="category"
                  value={values.category}
                  required
                  onChange={(event) => {
                    const next = event.target.value as ExpenseCategory;
                    setValues((current) => ({
                      ...current,
                      category: next,
                      custom_name: next === "other" ? current.custom_name : "",
                    }));
                  }}
                  aria-invalid={errors.category ? true : undefined}
                  aria-describedby={
                    errors.category ? "category-error" : undefined
                  }
                  className={cn(
                    inputClass(Boolean(errors.category)),
                    "appearance-none pr-10",
                  )}
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {expenseCategoryLabels[category]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
              </div>
              {errors.category ? (
                <FieldError id="category-error" message={errors.category} />
              ) : null}
            </div>

            {values.category === "other" ? (
              <div className="sm:col-span-2">
                <label
                  htmlFor="custom_name"
                  className="mb-1.5 block text-sm font-medium text-slate-800"
                >
                  Expense name
                  <span className="ml-0.5 text-red-600" aria-hidden>
                    *
                  </span>
                </label>
                <input
                  id="custom_name"
                  name="custom_name"
                  value={values.custom_name}
                  onChange={onInputChange}
                  placeholder="e.g. Tea, Food, Chai"
                  autoComplete="off"
                  maxLength={60}
                  required
                  aria-invalid={errors.custom_name ? true : undefined}
                  aria-describedby={
                    errors.custom_name ? "custom_name-error" : "custom_name-hint"
                  }
                  className={inputClass(Boolean(errors.custom_name))}
                />
                {errors.custom_name ? (
                  <FieldError
                    id="custom_name-error"
                    message={errors.custom_name}
                  />
                ) : (
                  <p
                    id="custom_name-hint"
                    className="mt-1.5 text-xs leading-5 text-slate-500"
                  >
                    Type the kind of expense. This will appear with the Other category.
                  </p>
                )}
              </div>
            ) : null}

            <div className="sm:col-span-2">
              <label
                htmlFor="description"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Description
                <span className="ml-0.5 text-red-600" aria-hidden>
                  *
                </span>
              </label>
              <input
                id="description"
                name="description"
                value={values.description}
                onChange={onInputChange}
                placeholder="Diesel for the Indore–Bhopal truck"
                autoComplete="off"
                maxLength={200}
                required
                aria-invalid={errors.description ? true : undefined}
                aria-describedby={
                  errors.description ? "description-error" : undefined
                }
                className={inputClass(Boolean(errors.description))}
              />
              {errors.description ? (
                <FieldError
                  id="description-error"
                  message={errors.description}
                />
              ) : null}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="amount"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Amount (INR)
                <span className="ml-0.5 text-red-600" aria-hidden>
                  *
                </span>
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <IndianRupee className="size-4" aria-hidden />
                </span>
                <input
                  id="amount"
                  name="amount"
                  inputMode="decimal"
                  value={values.amount}
                  onChange={onInputChange}
                  placeholder="1200.00"
                  required
                  aria-invalid={errors.amount ? true : undefined}
                  aria-describedby={
                    errors.amount ? "amount-error" : "amount-hint"
                  }
                  className={cn(
                    inputClass(Boolean(errors.amount)),
                    "pl-10",
                  )}
                />
              </div>
              {errors.amount ? (
                <FieldError id="amount-error" message={errors.amount} />
              ) : (
                <p
                  id="amount-hint"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  Enter a value greater than zero, for example 1200 or 1200.50.
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="notes"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Notes{" "}
                <span className="font-normal text-slate-500">(optional)</span>
              </label>
              <textarea
                id="notes"
                name="notes"
                rows={3}
                maxLength={500}
                value={values.notes}
                onChange={(event) => setField("notes", event.target.value)}
                placeholder="Bill number, vendor, or any internal note."
                aria-invalid={errors.notes ? true : undefined}
                aria-describedby={
                  errors.notes ? "notes-error" : "notes-hint"
                }
                className={cn(
                  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4",
                  errors.notes
                    ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
                    : "border-slate-200 focus:border-navy-600 focus:ring-navy-600/10",
                )}
              />
              {errors.notes ? (
                <FieldError id="notes-error" message={errors.notes} />
              ) : (
                <p
                  id="notes-hint"
                  className="mt-1.5 text-xs leading-5 text-slate-500"
                >
                  Visible to everyone who can open expense records.
                </p>
              )}
            </div>
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-navy-600" aria-hidden />
              <h2 className="text-sm font-semibold text-slate-900">
                Expense summary
              </h2>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-600">Date</dt>
                <dd className="font-medium text-slate-900">
                  {values.expense_date.trim() === ""
                    ? "—"
                    : formatIndiaDateOnly(values.expense_date)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-slate-600">
                  <Tag className="size-3.5 text-slate-400" aria-hidden />
                  Category
                </dt>
                <dd className="font-medium text-slate-900">
                  {values.category === "other" && values.custom_name.trim()
                    ? `Other · ${values.custom_name.trim()}`
                    : expenseCategoryLabels[values.category]}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-slate-100 pt-2.5">
                <dt className="text-slate-600">Amount</dt>
                <dd className="text-base font-semibold text-slate-900">
                  {values.amount.trim() === ""
                    ? "—"
                    : formatInr(parseAmount(values.amount))}
                </dd>
              </div>
            </dl>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-200/70">
              Expenses are deducted from collection when profit is calculated in
              the accounting phase.
            </p>

            <button
              type="submit"
              disabled={pending}
              className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {pending ? (
                <>
                  <LoaderCircle className="size-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="size-4" aria-hidden />
                  {isEdit ? "Save changes" : "Save expense"}
                </>
              )}
            </button>

            <Link
              href={expenseId ? `/expenses/${expenseId}` : "/expenses"}
              className="mt-2 flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              Cancel
            </Link>
          </section>

          <div className="flex gap-2.5 rounded-xl bg-navy-950/[0.03] px-4 py-3 text-xs leading-5 text-slate-600 ring-1 ring-slate-200/70">
            <StickyNote
              className="mt-0.5 size-4 shrink-0 text-navy-600"
              aria-hidden
            />
            <p>
              Operators can record and edit expenses. Only the owner can
              archive, restore, or view the activity history.
            </p>
          </div>
        </aside>
      </div>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p
      id={id}
      className="mt-1.5 flex items-start gap-1.5 text-xs font-medium leading-5 text-red-700"
    >
      <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

function parseAmount(value: string): number {
  const cleaned = value.replace(/[,\s₹]/g, "");

  if (cleaned === "") {
    return 0;
  }

  const amount = Number(cleaned);
  return Number.isFinite(amount) ? amount : 0;
}
