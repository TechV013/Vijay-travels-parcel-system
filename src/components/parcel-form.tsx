"use client";

import Link from "next/link";
import {
  useActionState,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  ChevronDown,
  CircleAlert,
  FileText,
  IndianRupee,
  LoaderCircle,
  MapPin,
  Phone,
  Save,
  StickyNote,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/cn";
import { formatInr } from "@/lib/format";
import {
  createParcelAction,
  updateParcelAction,
  type ParcelFormState,
} from "@/lib/parcels/actions";
import {
  PARCEL_DESTINATIONS,
  PARCEL_ORIGIN,
  PAYMENT_MODES,
  PAYMENT_STATUSES,
  parcelRouteLabel,
  paymentModeLabels,
  paymentStatusLabels,
} from "@/lib/parcels/schema";
import type { PaymentStatus } from "@/lib/db/types";

export type ParcelFormDefaults = {
  booking_date: string;
  bill_number: string;
  sender_phone: string;
  origin: string;
  destination: string;
  delivery_place: string;
  goods_description: string;
  collection_amount: string;
  payment_status: PaymentStatus;
  payment_mode: "" | "cash" | "upi";
  notes: string;
};

type Props = {
  mode: "create" | "edit";
  defaults: ParcelFormDefaults;
  parcelId?: number;
  parcelNumber?: string;
  /** Legacy destination (pre-fixed-route) to keep editable on old records. */
  legacyDestination?: string;
};

const fieldClass =
  "block h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20";

const fieldWithErrorClass =
  "border-rose-300 bg-rose-50/30 text-rose-950 placeholder:text-rose-300 focus:border-rose-400 focus:ring-rose-500/20";

const labelClass = "block text-sm font-medium text-slate-900";

export function ParcelForm({
  mode,
  defaults,
  parcelId,
  parcelNumber,
  legacyDestination,
}: Props) {
  const action = mode === "create" ? createParcelAction : updateParcelAction;
  const [state, formAction, pending] = useActionState<ParcelFormState, FormData>(
    action,
    undefined,
  );
  const [collectionAmount, setCollectionAmount] = useState(
    defaults.collection_amount,
  );

  const submitLabel = pending
    ? mode === "create"
      ? "Saving parcel..."
      : "Saving changes..."
    : mode === "create"
      ? "Save Parcel"
      : "Save Changes";

  const cancelHref =
    mode === "edit" && parcelId ? `/parcels/${parcelId}` : "/parcels";

  const destinationOptions = [...PARCEL_DESTINATIONS] as string[];
  const legacy =
    legacyDestination && !destinationOptions.includes(legacyDestination)
      ? legacyDestination
      : null;
  if (legacy) destinationOptions.unshift(legacy);

  return (
    <form action={formAction} className="space-y-6">
      {mode === "edit" && parcelId ? (
        <input type="hidden" name="id" value={parcelId} />
      ) : null}
      {/* Origin is fixed to Agra. */}
      <input type="hidden" name="origin" value={PARCEL_ORIGIN} />

      {state?.status === "error" ? <FormError message={state.message} /> : null}

      <FormSection
        icon={CalendarDays}
        title="Booking details"
        description={
          mode === "create"
            ? "The booking date is recorded in India time and can be adjusted if needed."
            : "Update the booking details. The parcel number stays the same."
        }
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <label htmlFor="booking_date" className={labelClass}>
              Booking date <RequiredMark />
            </label>
            <input
              id="booking_date"
              name="booking_date"
              type="date"
              required
              defaultValue={defaults.booking_date}
              aria-invalid={Boolean(state?.fieldErrors.booking_date)}
              aria-describedby={
                state?.fieldErrors.booking_date ? "booking_date-error" : undefined
              }
              className={cn(
                fieldClass,
                state?.fieldErrors.booking_date && fieldWithErrorClass,
              )}
            />
            <FieldError
              id="booking_date-error"
              message={state?.fieldErrors.booking_date}
            />
          </div>

          {mode === "edit" && parcelNumber ? (
            <div className="space-y-2">
              <p className={labelClass}>Parcel number</p>
              <div className="flex h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800">
                {parcelNumber}
              </div>
              <p className="text-xs text-slate-500">
                The parcel number cannot be changed.
              </p>
            </div>
          ) : null}
        </div>
      </FormSection>

      <FormSection
        icon={FileText}
        title="Bill details"
        description="Enter the bill number and the contact phone number."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id="bill_number"
            name="bill_number"
            label="Bill number"
            required
            defaultValue={defaults.bill_number}
            placeholder="Enter bill number"
            autoComplete="off"
            maxLength={60}
            error={state?.fieldErrors.bill_number}
          />
          <Field
            id="sender_phone"
            name="sender_phone"
            label="Phone number"
            required
            type="tel"
            inputMode="tel"
            defaultValue={defaults.sender_phone}
            placeholder="10-digit mobile number"
            autoComplete="tel"
            maxLength={20}
            icon={Phone}
            error={state?.fieldErrors.sender_phone}
          />
        </div>
      </FormSection>

      <FormSection
        icon={MapPin}
        title="Route and goods"
        description="Route is fixed from Agra. Choose the destination and describe the goods."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2">
            <p className={labelClass}>
              From <RequiredMark />
            </p>
            <div className="flex h-11 items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-800">
              {PARCEL_ORIGIN}
            </div>
            <p className="text-xs text-slate-500">Starting city is fixed to Agra.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="destination" className={labelClass}>
              To (route) <RequiredMark />
            </label>
            <div className="relative">
              <select
                id="destination"
                name="destination"
                required
                defaultValue={defaults.destination}
                aria-invalid={Boolean(state?.fieldErrors.destination)}
                aria-describedby={
                  state?.fieldErrors.destination ? "destination-error" : undefined
                }
                className={cn(
                  "block h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20",
                  state?.fieldErrors.destination && fieldWithErrorClass,
                )}
              >
                <option value="">Select a route</option>
                {destinationOptions.map((city) => (
                  <option key={city} value={city}>
                    {parcelRouteLabel(city)}
                    {legacy && city === legacy ? " (legacy)" : ""}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
              />
            </div>
            <FieldError
              id="destination-error"
              message={state?.fieldErrors.destination}
            />
          </div>

          <Field
            id="delivery_place"
            name="delivery_place"
            label="To (delivery place / in-between)"
            defaultValue={defaults.delivery_place}
            placeholder="Where to deliver (between route)"
            error={state?.fieldErrors.delivery_place}
            className="md:col-span-2"
          />

          <div className="space-y-2 md:col-span-2">
            <label htmlFor="goods_description" className={labelClass}>
              Goods description <RequiredMark />
            </label>
            <textarea
              id="goods_description"
              name="goods_description"
              required
              rows={3}
              defaultValue={defaults.goods_description}
              placeholder="What is being sent? For example: 2 cartons of clothes"
              aria-invalid={Boolean(state?.fieldErrors.goods_description)}
              aria-describedby={
                state?.fieldErrors.goods_description
                  ? "goods_description-error"
                  : undefined
              }
              className={cn(
                "block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20",
                state?.fieldErrors.goods_description && fieldWithErrorClass,
              )}
            />
            <FieldError
              id="goods_description-error"
              message={state?.fieldErrors.goods_description}
            />
          </div>
        </div>
      </FormSection>

      <FormSection
        icon={IndianRupee}
        title="Parcel details"
        description="Record the collection amount, payment status, and payment mode."
      >
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id="collection_amount"
            name="collection_amount"
            label="Collection amount (₹)"
            required
            inputMode="decimal"
            defaultValue={defaults.collection_amount}
            onValueChange={setCollectionAmount}
            placeholder="0.00"
            error={state?.fieldErrors.collection_amount}
          />

          <div className="space-y-2">
            <label htmlFor="payment_status" className={labelClass}>
              Payment status <RequiredMark />
            </label>
            <div className="relative">
              <select
                id="payment_status"
                name="payment_status"
                required
                defaultValue={defaults.payment_status}
                aria-invalid={Boolean(state?.fieldErrors.payment_status)}
                aria-describedby={
                  state?.fieldErrors.payment_status
                    ? "payment_status-error"
                    : undefined
                }
                className={cn(
                  "block h-11 w-full appearance-none rounded-xl border border-slate-300 bg-white px-3 pr-10 text-sm text-slate-900 shadow-sm outline-none transition focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20",
                  state?.fieldErrors.payment_status && fieldWithErrorClass,
                )}
              >
                {PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {paymentStatusLabels[status]}
                  </option>
                ))}
              </select>
              <ChevronDown
                aria-hidden
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-slate-500"
              />
            </div>
            <FieldError
              id="payment_status-error"
              message={state?.fieldErrors.payment_status}
            />
          </div>

          <div className="space-y-2 md:col-span-2">
            <p className={labelClass}>
              Payment mode <RequiredMark />
            </p>
            <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment mode">
              {PAYMENT_MODES.map((mode) => (
                <label
                  key={mode}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 shadow-sm transition",
                    "border-slate-300 bg-white hover:border-navy-400 hover:bg-slate-50 has-[:checked]:border-navy-700 has-[:checked]:bg-navy-50 has-[:checked]:ring-1 has-[:checked]:ring-navy-700",
                  )}
                >
                  <input
                    type="radio"
                    name="payment_mode"
                    value={mode}
                    required
                    defaultChecked={defaults.payment_mode === mode}
                    className="size-4 border-slate-300 text-navy-800 focus:ring-navy-600"
                    aria-describedby={
                      state?.fieldErrors.payment_mode ? "payment_mode-error" : undefined
                    }
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-slate-900">{paymentModeLabels[mode]}</span>
                    <span className="block text-xs text-slate-500">{mode === "cash" ? "Cash received at counter" : "UPI / online payment received"}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldError id="payment_mode-error" message={state?.fieldErrors.payment_mode} />
          </div>
        </div>

        <ParcelSummary collectionAmount={collectionAmount} />
      </FormSection>

      <FormSection
        icon={StickyNote}
        title="Notes"
        description="Optional. Use this for anything the office should remember about this parcel."
      >
        <div className="space-y-2">
          <label htmlFor="notes" className={labelClass}>
            Notes <span className="font-normal text-slate-500">(optional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            defaultValue={defaults.notes}
            placeholder="Any extra detail for this parcel"
            aria-invalid={Boolean(state?.fieldErrors.notes)}
            aria-describedby={state?.fieldErrors.notes ? "notes-error" : undefined}
            className={cn(
              "block w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-navy-600 focus:ring-2 focus:ring-navy-600/20",
              state?.fieldErrors.notes && fieldWithErrorClass,
            )}
          />
          <FieldError id="notes-error" message={state?.fieldErrors.notes} />
        </div>
      </FormSection>

      <div className="sticky bottom-0 z-10 -mx-1 mt-2 rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-[0_-8px_24px_-12px_rgba(15,23,42,0.25)] backdrop-blur supports-[backdrop-filter]:bg-white/85 sm:mx-0 sm:flex sm:items-center sm:justify-between sm:gap-4 sm:px-5">
        <p className="mb-3 text-xs text-slate-500 sm:mb-0">
          <span className="font-medium text-slate-700">Ready to save?</span> Review the details, then submit.
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
          <Link
            href={cancelHref}
            className="inline-flex h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-navy-950 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-navy-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {pending ? (
              <LoaderCircle aria-hidden className="size-4 animate-spin" />
            ) : (
              <Save aria-hidden className="size-4" />
            )}
            {submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

function FormSection({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-50 text-navy-800">
            <Icon aria-hidden className="size-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-navy-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">{description}</p>
          </div>
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6">{children}</div>
    </section>
  );
}

function Field({
  id,
  label,
  required,
  error,
  icon: Icon,
  onValueChange,
  className,
  onChange,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "className" | "onChange"> & {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  icon?: LucideIcon;
  onValueChange?: (value: string) => void;
  className?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
}) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onValueChange?.(event.target.value);
    onChange?.(event);
  };

  return (
    <div className={cn("space-y-2", className)}>
      <label htmlFor={id} className={labelClass}>
        {label} {required ? <RequiredMark /> : null}
      </label>
      <div className="relative">
        {Icon ? (
          <Icon
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400"
          />
        ) : null}
        <input
          id={id}
          required={required}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          {...props}
          onChange={handleChange}
          className={cn(
            fieldClass,
            Icon && "pl-10",
            error && fieldWithErrorClass,
            className,
          )}
        />
      </div>
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}

function RequiredMark() {
  return <span className="text-rose-600">*</span>;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} role="alert" className="text-sm text-rose-700">
      {message}
    </p>
  );
}

function FormError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      aria-live="polite"
      className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
    >
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>{message}</p>
    </div>
  );
}

function ParcelSummary({ collectionAmount }: { collectionAmount: string }) {
  const amount = parseAmount(collectionAmount);

  return (
    <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
        Parcel summary
      </p>
      <div className="mt-3 flex items-center justify-between gap-4 text-sm">
        <span className="text-slate-600">Collection amount</span>
        <span className="font-semibold text-slate-900">
          {amount === null ? "—" : formatInr(amount)}
        </span>
      </div>
    </div>
  );
}

function parseAmount(value: string): number | null {
  const normalized = value.replace(/[,\s₹₨]/g, "").trim();

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : null;
}
