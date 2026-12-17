import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CircleCheck,
  History,
  MapPin,
  Package,
  Pencil,
  ShieldCheck,
  Truck,
} from "lucide-react";

import { ArchiveControls } from "@/components/archive-controls";
import { DeleteRecordControl } from "@/components/delete-record-control";
import { PageHeader } from "@/components/page-header";
import {
  ArchivedBadge,
  PaymentStatusBadge,
} from "@/components/status-badges";
import { requireProfile } from "@/lib/auth/dal";
import { formatIndiaDateOnly, formatIndiaDateTime, formatInr } from "@/lib/format";
import { archiveParcelAction, deleteParcelAction, restoreParcelAction } from "@/lib/parcels/actions";
import { parseParcelId, paymentModeLabels } from "@/lib/parcels/schema";
import { query } from "@/lib/pg";
import type {
  ActivityLogRow,
  ParcelRow,
} from "@/lib/db/types";

export const metadata = {
  title: "Parcel record",
};

export default async function ParcelPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; updated?: string }>;
}) {
  const profile = await requireProfile();
  const { id } = await params;
  const parcelId = parseParcelId(id);

  if (!parcelId) {
    notFound();
  }

  const parcelRows = await query<ParcelRow>(
    "SELECT * FROM public.parcels WHERE id = $1",
    [parcelId],
  );

  if (parcelRows.length === 0) {
    notFound();
  }

  const parcel = parcelRows[0];
  const { created, updated } = await searchParams;
  const isAdmin = profile.role === "admin";
  const isArchived = parcel.archived_at !== null;

  let activity: ActivityLogRow[] = [];
  const actorNames = new Map<string, string>();

  if (isAdmin) {
    activity = await query<ActivityLogRow>(
      `SELECT * FROM public.activity_log
        WHERE entity_type = 'parcel' AND entity_id = $1
        ORDER BY created_at DESC
        LIMIT 20`,
      [String(parcelId)],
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
        eyebrow="Parcel record"
        title={`Parcel ${parcel.parcel_number}`}
        description={`Booked ${formatIndiaDateOnly(parcel.booking_date)} · ${parcel.origin} to ${parcel.destination}`}
      />

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/parcels"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All parcel records
        </Link>

        {isAdmin && !isArchived ? (
          <Link
            href={`/parcels/${parcel.id}/edit`}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <Pencil className="size-4" aria-hidden />
            Edit parcel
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
            <p className="font-medium">
              Parcel {parcel.parcel_number} saved.
            </p>
            <p className="mt-0.5 text-xs leading-5 text-emerald-800">
              The parcel number was generated automatically. Record another
              parcel whenever you are ready.
            </p>
            <Link
              href="/parcels/new"
              className="mt-1 inline-block text-xs font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-950"
            >
              Add another parcel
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
          <Package className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            This parcel is archived. It is hidden from the active register and
            cannot be edited until the owner restores it.
          </p>
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-950 text-brand-400">
                <Truck className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Journey</h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Route, contents, and internal notes for this parcel.
                </p>
              </div>
            </div>

            <div className="px-5 py-5">
              <div className="flex flex-wrap items-center gap-3 rounded-xl bg-slate-50 px-4 py-3 ring-1 ring-slate-200/70">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    From
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                    {parcel.origin}
                  </p>
                </div>
                <MapPin className="size-4 shrink-0 text-brand-600" aria-hidden />
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
                    To
                  </p>
                  <p className="mt-0.5 truncate text-sm font-medium text-slate-900">
                    {parcel.destination}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-4">
                <DetailRow label="Goods">{parcel.goods_description}</DetailRow>
                <DetailRow label="To (delivery place)">{parcel.delivery_place || "?"}</DetailRow>
                <DetailRow label="Booking date">
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-slate-400" aria-hidden />
                    {formatIndiaDateOnly(parcel.booking_date)}
                  </span>
                </DetailRow>
                <DetailRow label="Notes">
                  {parcel.notes ? (
                    <span className="whitespace-pre-line">{parcel.notes}</span>
                  ) : (
                    <span className="text-slate-400">No notes</span>
                  )}
                </DetailRow>
              </dl>
            </div>
          </section>

          <div className="grid gap-5 sm:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                Bill details
              </p>
              <dl className="mt-4 space-y-3">
                <div>
                  <dt className="text-xs text-slate-500">Bill number</dt>
                  <dd className="mt-0.5 text-sm font-medium text-slate-900">{parcel.bill_number}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Phone number</dt>
                  <dd className="mt-0.5 text-sm text-slate-900">{parcel.sender_phone}</dd>
                </div>
              </dl>
            </section>
          </div>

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
              Only the owner can archive this parcel or view its activity
              history.
            </p>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                {parcel.parcel_number}
              </span>
              <PaymentStatusBadge status={parcel.payment_status} />
              {isArchived ? <ArchivedBadge /> : null}
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <SummaryRow
                label="Collection"
                value={formatInr(parcel.collection_amount)}
              />
              <SummaryRow label="Payment status">
                <PaymentStatusBadge status={parcel.payment_status} />
              </SummaryRow>
              <SummaryRow label="Payment mode">
                {parcel.payment_mode ? (
                  <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800">
                    {paymentModeLabels[parcel.payment_mode]}
                  </span>
                ) : (
                  <span className="text-sm text-slate-500">Not set</span>
                )}
              </SummaryRow>
            </dl>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-200/70">
              Net profit is calculated after expenses in the accounting phase.
            </p>
          </section>

          {isAdmin ? (
            <>
              <ArchiveControls
                id={parcel.id}
                isArchived={isArchived}
                noun="parcel"
                archiveAction={archiveParcelAction}
                restoreAction={restoreParcelAction}
              />
              <DeleteRecordControl id={parcel.id} noun="parcel" action={deleteParcelAction} />
            </>
          ) : null}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">
              Record
            </h2>
            <dl className="mt-3 space-y-2 text-xs text-slate-600">
              <SummaryRow
                label="Created"
                value={formatIndiaDateTime(parcel.created_at)}
              />
              <SummaryRow
                label="Updated"
                value={formatIndiaDateTime(parcel.updated_at)}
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

function SummaryRow({ label, value, children }: { label: string; value?: string; children?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-slate-600">{label}</dt>
      <dd className="text-right font-medium text-slate-900">{children ?? value}</dd>
    </div>
  );
}

function activityDot(action: string): string {
  switch (action) {
    case "parcel.created":
    case "parcel.restored":
      return "bg-emerald-500";
    case "parcel.archived":
      return "bg-amber-500";
    default:
      return "bg-navy-600";
  }
}
