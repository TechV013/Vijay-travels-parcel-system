import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CircleCheck,
  History,
  Pencil,
  ReceiptIndianRupee,
  ShieldCheck,
} from "lucide-react";

import { ArchiveControls } from "@/components/archive-controls";
import { DeleteRecordControl } from "@/components/delete-record-control";
import { ExpenseCategoryBadge } from "@/components/expense-category-badge";
import { PageHeader } from "@/components/page-header";
import { ArchivedBadge } from "@/components/status-badges";
import { requireProfile } from "@/lib/auth/dal";
import {
  archiveExpenseAction,
  deleteExpenseAction,
  restoreExpenseAction,
} from "@/lib/expenses/actions";
import {
  expenseCategoryLabels,
  parseExpenseId,
  splitExpenseDescription,
} from "@/lib/expenses/schema";
import { formatIndiaDateOnly, formatIndiaDateTime, formatInr } from "@/lib/format";
import { query } from "@/lib/pg";
import type {
  ActivityLogRow,
  ExpenseRow,
} from "@/lib/db/types";

export const metadata = {
  title: "Expense record",
};

export default async function ExpensePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const profile = await requireProfile();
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
  const { customName, description } = splitExpenseDescription(
    expense.category,
    expense.description,
  );
  const { created, updated } = await searchParams;
  const isAdmin = profile.role === "admin";
  const isArchived = expense.archived_at !== null;

  let activity: ActivityLogRow[] = [];
  const actorNames = new Map<string, string>();

  if (isAdmin) {
    activity = await query<ActivityLogRow>(
      `SELECT * FROM public.activity_log
        WHERE entity_type = 'expense' AND entity_id = $1
        ORDER BY created_at DESC
        LIMIT 20`,
      [String(expenseId)],
    );

    const actorIds = [
      ...new Set(
        activity
          .map((entry) => entry.actor_id)
          .filter((actorId): actorId is string => Boolean(actorId)),
      ),
    ];

    if (actorIds.length > 0) {
      const actors = await query<{ id: string; full_name: string }>(
        "SELECT id, full_name FROM public.profiles WHERE id = ANY($1::uuid[])",
        [actorIds],
      );

      actors.forEach((actor) => {
        actorNames.set(actor.id, actor.full_name);
      });
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Finance"
        title="Expense record"
        description={`${customName ? `${customName} · ${description}` : description} · ${formatIndiaDateOnly(expense.expense_date)}`}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/expenses"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Expenses
        </Link>

        {!isArchived ? (
          <Link
            href={`/expenses/${expense.id}/edit`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <Pencil className="size-4" aria-hidden />
            Edit expense
          </Link>
        ) : null}
      </div>

      {created === "1" ? (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <div>
            <p className="font-medium">Expense saved.</p>
            <p className="mt-0.5 text-xs leading-5 text-emerald-800">
              It now counts toward the expense total for its date.
            </p>
            <Link
              href="/expenses/new"
              className="mt-1 inline-block text-xs font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-950"
            >
              Record another expense
            </Link>
          </div>
        </div>
      ) : null}

      {updated === "1" ? (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p className="font-medium">Changes saved.</p>
        </div>
      ) : null}

      {isArchived ? (
        <div
          role="status"
          className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          <ReceiptIndianRupee className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            This expense is archived. It is excluded from the active register
            and cannot be edited until the owner restores it.
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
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
                  What this cost was for, and any internal notes.
                </p>
              </div>
            </div>

            <div className="px-5 py-5">
              <p className="text-base font-medium leading-7 text-slate-900">
                {description}
              </p>

              <dl className="mt-5 space-y-4">
                <DetailRow label="Category">
                  <div>
                    <ExpenseCategoryBadge category={expense.category} />
                    {customName ? (
                      <p className="mt-1.5 text-sm text-slate-700">{customName}</p>
                    ) : null}
                  </div>
                </DetailRow>
                <DetailRow label="Expense date">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-slate-400" aria-hidden />
                    {formatIndiaDateOnly(expense.expense_date)}
                  </span>
                </DetailRow>
                <DetailRow label="Notes">
                  {expense.notes ? (
                    <span className="whitespace-pre-line">{expense.notes}</span>
                  ) : (
                    <span className="text-slate-400">No notes</span>
                  )}
                </DetailRow>
              </dl>
            </div>
          </section>

          {isAdmin ? (
            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <History className="size-4 text-navy-600" aria-hidden />
                  Activity history
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-navy-950/[0.04] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-navy-700 ring-1 ring-slate-200">
                  <ShieldCheck className="size-3" aria-hidden />
                  Owner only
                </span>
              </div>

              {activity.length > 0 ? (
                <ol className="space-y-4 px-5 py-5">
                  {activity.map((entry) => (
                    <li key={entry.id} className="flex gap-3">
                      <span
                        aria-hidden
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${activityDot(entry.action)}`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm leading-5 text-slate-800">
                          {entry.summary}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {(entry.actor_id
                            ? actorNames.get(entry.actor_id)
                            : null) ?? "System"}{" "}
                          · {formatIndiaDateTime(entry.created_at)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="px-5 py-5 text-sm text-slate-500">
                  No activity recorded yet.
                </p>
              )}
            </section>
          ) : (
            <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600 ring-1 ring-slate-200/70">
              Only the owner can archive this expense or view its activity
              history.
            </p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Amount
            </p>
            <p className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
              {formatInr(expense.amount)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              <ExpenseCategoryBadge category={expense.category} />
              {isArchived ? <ArchivedBadge /> : null}
            </div>
            {customName ? (
              <p className="mt-2 text-sm font-medium text-slate-800">
                {customName}
              </p>
            ) : null}

            <dl className="mt-4 space-y-2.5 border-t border-slate-100 pt-3 text-sm">
              <SummaryRow
                label="Date"
                value={formatIndiaDateOnly(expense.expense_date)}
              />
              <SummaryRow
                label="Category"
                value={
                  customName
                    ? `Other · ${customName}`
                    : expenseCategoryLabels[expense.category]
                }
              />
            </dl>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-200/70">
              Net profit is calculated as collection minus
              expenses in the accounting phase.
            </p>
          </section>

          {isAdmin ? (
            <>
              <ArchiveControls
                id={expense.id}
                isArchived={isArchived}
                noun="expense"
                archiveAction={archiveExpenseAction}
                restoreAction={restoreExpenseAction}
              />
              <DeleteRecordControl id={expense.id} noun="expense" action={deleteExpenseAction} />
            </>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Record
            </h2>
            <dl className="mt-3 space-y-2 text-xs text-slate-600">
              <SummaryRow
                label="Created"
                value={formatIndiaDateTime(expense.created_at)}
              />
              <SummaryRow
                label="Updated"
                value={formatIndiaDateTime(expense.updated_at)}
              />
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium uppercase tracking-[0.1em] text-slate-500">
        {label}
      </dt>
      <dd className="text-sm leading-6 text-slate-800">{children}</dd>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function activityDot(action: string): string {
  switch (action) {
    case "expense.created":
    case "expense.restored":
      return "bg-emerald-500";
    case "expense.archived":
      return "bg-amber-500";
    default:
      return "bg-navy-600";
  }
}
