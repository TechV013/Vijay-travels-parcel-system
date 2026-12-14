import Link from "next/link";
import {
  Archive,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  PackageOpen,
  Plus,
  SearchX,
} from "lucide-react";

import { ParcelRegisterFiltersBar } from "@/components/parcel-register-filters";
import {
  ArchivedBadge,
  PaymentStatusBadge,
} from "@/components/status-badges";
import { formatIndiaShortDateOnly, formatInr } from "@/lib/format";
import {
  buildParcelRegisterHref,
  hasRegisterFilters,
  PARCEL_REGISTER_PAGE_SIZE,
  type ParcelRegisterFilters,
} from "@/lib/parcels/register";
import type { ParcelRow } from "@/lib/db/types";

export function ParcelRegister({
  rows,
  total,
  page,
  filters,
  isAdmin,
}: {
  rows: ParcelRow[];
  total: number;
  page: number;
  filters: ParcelRegisterFilters;
  isAdmin: boolean;
}) {
  const totalPages = Math.max(
    1,
    Math.ceil(total / PARCEL_REGISTER_PAGE_SIZE),
  );
  const isFiltered = hasRegisterFilters(filters);
  const scopeLabel =
    filters.view === "archived"
      ? "Archived parcels"
      : filters.view === "all"
        ? "All parcels"
        : "Active parcels";

  return (
    <div className="space-y-5">
      <ParcelRegisterFiltersBar filters={filters} isAdmin={isAdmin} />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {scopeLabel}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {total} {total === 1 ? "parcel" : "parcels"}
              {isFiltered ? " matching these filters" : ""}
              {totalPages > 1
                ? ` · Page ${page} of ${totalPages}`
                : ""}
            </p>
          </div>

          {rows.length > 0 ? (
            filters.view === "archived" ? (
              <Link
                href="/parcels"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
              >
                <ArrowRight className="size-3.5" aria-hidden />
                Active register
              </Link>
            ) : (
              <Link
                href="/parcels/new"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-navy-950 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
              >
                <Plus className="size-3.5" aria-hidden />
                New parcel
              </Link>
            )
          ) : null}
        </div>

        {rows.length > 0 ? (
          <>
            <div
              aria-hidden
              className="hidden border-b border-slate-100 bg-slate-50/70 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-4"
            >
              <span>Parcel</span>
              <span>Route and goods</span>
              <span>Sender and receiver</span>
              <span className="text-right">Amounts</span>
            </div>

            <ul role="list" className="divide-y divide-slate-100">
              {rows.map((parcel) => (
                <li key={parcel.id}>
                  <ParcelRegisterRow parcel={parcel} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <RegisterEmptyState
            filters={filters}
            isFiltered={isFiltered}
            isAdmin={isAdmin}
          />
        )}

        <ParcelRegisterPagination
          filters={filters}
          page={page}
          totalPages={totalPages}
        />
      </section>
    </div>
  );
}

function ParcelRegisterRow({ parcel }: { parcel: ParcelRow }) {
  return (
    <Link
      href={`/parcels/${parcel.id}`}
      className="group block px-4 py-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-navy-600 sm:px-5 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[13px] font-semibold tracking-tight text-navy-950">
            {parcel.parcel_number}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <PaymentStatusBadge status={parcel.payment_status} />
            {parcel.archived_at ? <ArchivedBadge /> : null}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {formatIndiaShortDateOnly(parcel.booking_date)}
          </p>
        </div>
        <ChevronRight
          className="mt-1 size-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-navy-600 lg:hidden"
          aria-hidden
        />
      </div>

      <div className="mt-3 min-w-0 lg:mt-0">
        <p className="flex items-center gap-1.5 text-sm font-medium text-slate-900">
          <span className="truncate">{parcel.origin}</span>
          <ArrowRight
            className="size-3.5 shrink-0 text-brand-600"
            aria-hidden
          />
          <span className="truncate">{parcel.destination}</span>
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {parcel.goods_description}
        </p>
      </div>

      <div className="mt-2 min-w-0 lg:mt-0">
        <p className="truncate text-sm text-slate-700">
          {parcel.sender_name}{" "}
          <span className="text-slate-400">to</span>{" "}
          {parcel.receiver_name}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {parcel.sender_phone} · {parcel.receiver_phone}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:mt-0 lg:block lg:border-0 lg:pt-0 lg:text-right">
        <p className="text-sm font-semibold text-slate-900">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 lg:sr-only">
            Collection{" "}
          </span>
          {formatInr(parcel.collection_amount)}
        </p>
        <p className="text-xs text-slate-500">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500 lg:sr-only">
            Driver{" "}
          </span>
          {formatInr(parcel.driver_payable)}
        </p>
      </div>
    </Link>
  );
}

function RegisterEmptyState({
  filters,
  isFiltered,
  isAdmin,
}: {
  filters: ParcelRegisterFilters;
  isFiltered: boolean;
  isAdmin: boolean;
}) {
  const isArchivedView = filters.view === "archived";
  const Icon = isFiltered ? SearchX : isArchivedView ? Archive : PackageOpen;

  const title = isFiltered
    ? "No parcels match these filters"
    : isArchivedView
      ? "No archived parcels"
      : filters.view === "all"
        ? "No parcels yet"
        : "No active parcels";

  const body = isFiltered
    ? "Try a different parcel number, phone number, or booking date range."
    : isArchivedView
      ? `Archived parcels appear here after ${isAdmin ? "you archive one" : "the owner archives one"}. Nothing is deleted.`
      : filters.view === "all"
        ? "Book the first parcel and it will appear here with its generated number."
        : `New parcels appear here as soon as they are booked. Archived parcels stay in ${isAdmin ? "your" : "the owner's"} archived view.`;

  const clearHref = buildParcelRegisterHref(
    {
      ...filters,
      q: "",
      status: "all",
      from: "",
      to: "",
      page: 1,
    },
    1,
  );

  return (
    <div className="px-5 py-12 text-center sm:py-16">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500 ring-1 ring-slate-200">
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-slate-600">
        {body}
      </p>

      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {isFiltered ? (
          <Link
            href={clearHref}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            Clear filters
          </Link>
        ) : isArchivedView ? (
          <Link
            href="/parcels"
            className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            View active parcels
          </Link>
        ) : (
          <Link
            href="/parcels/new"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-navy-950 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <Plus className="size-4" aria-hidden />
            New parcel
          </Link>
        )}
      </div>
    </div>
  );
}

function ParcelRegisterPagination({
  filters,
  page,
  totalPages,
}: {
  filters: ParcelRegisterFilters;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const previousHref =
    page > 1 ? buildParcelRegisterHref(filters, page - 1) : null;
  const nextHref =
    page < totalPages ? buildParcelRegisterHref(filters, page + 1) : null;

  return (
    <nav
      aria-label="Parcel register pages"
      className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5"
    >
      <p className="text-xs text-slate-500">
        Page {page} of {totalPages} · {PARCEL_REGISTER_PAGE_SIZE} per page
      </p>

      <div className="flex items-center gap-2">
        {previousHref ? (
          <Link
            href={previousHref}
            rel="prev"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            <ChevronLeft className="size-3.5" aria-hidden />
            Previous
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"
          >
            <ChevronLeft className="size-3.5" aria-hidden />
            Previous
          </span>
        )}

        {nextHref ? (
          <Link
            href={nextHref}
            rel="next"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            Next
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-400"
          >
            Next
            <ChevronRight className="size-3.5" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}
