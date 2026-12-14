"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import {
  CalendarDays,
  ChevronDown,
  CircleAlert,
  IndianRupee,
  LoaderCircle,
  MapPin,
  Package,
  Save,
  StickyNote,
  UserRound,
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
  PAYMENT_STATUSES,
  paymentStatusLabels,
} from "@/lib/parcels/schema";
import type { PaymentStatus } from "@/lib/db/types";

export type ParcelFormDefaults = {
  booking_date: string;
  sender_name: string;
  sender_phone: string;
  receiver_name: string;
  receiver_phone: string;
  origin: string;
  destination: string;
  goods_description: string;
  collection_amount: string;
  driver_payable: string;
  payment_status: PaymentStatus;
  notes: string;
};

const inputClass = (hasError: boolean) =>
  cn(
    "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4",
    hasError
      ? "border-red-300 focus:border-red-500 focus:ring-red-500/10"
      : "border-slate-200 focus:border-navy-600 focus:ring-navy-600/10",
  );

export function ParcelForm({
  mode,
  parcelId,
  defaults,
}: {
  mode: "create" | "edit";
  parcelId?: number;
  defaults: ParcelFormDefaults;
}) {
  const [state, formAction, pending] = useActionState<
    ParcelFormState,
    FormData
  >(mode === "create" ? createParcelAction : updateParcelAction, undefined);
  // Kept controlled so the live money summary stays in sync and the values
  // remain available if the Server Action returns validation errors.
  const [values, setValues] = useState<ParcelFormDefaults>(defaults);

  const errors = state?.status === "error" ? state.fieldErrors : {};
  const margin =
    parseAmount(values.collection_amount) -
    parseAmount(values.driver_payable);
  const hasAmounts =
    values.collection_amount.trim() !== "" ||
    values.driver_payable.trim() !== "";
  const isEdit = mode === "edit";

  function setField<K extends keyof ParcelFormDefaults>(
    key: K,
    value: ParcelFormDefaults[K],
  ) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function onInputChange(event: ChangeEvent<HTMLInputElement>) {
    const key = event.target.name as keyof ParcelFormDefaults;
    setField(key, event.target.value);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        // Dispatch manually instead of using a form action: React resets an
        // action form as soon as it is submitted, which would wipe the fields
        // when validation fails. The transition marks the action pending while
        // keeping every value in place.
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
    >
      {parcelId ? <input type="hidden" name="id" value={parcelId} /> : null}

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
        <div className="space-y-5">
          <FormSection
            icon={Package}
            title="Parcel details"
            description="Booking date, payment state, and the money for this parcel."
          >
            <TextField
              name="booking_date"
              label="Booking date"
              type="date"
              value={values.booking_date}
              onChange={onInputChange}
              error={errors.booking_date}
              hint="Business date in India Standard Time."
              required
            />

            <div>
              <label
                htmlFor="payment_status"
                className="mb-1.5 block text-sm font-medium text-slate-800"
              >
                Payment status
                <span className="ml-0.5 text-red-600" aria-hidden>
                  *
                </span>
              </label>
              <div className="relative">
                <select
                  id="payment_status"
                  name="payment_status"
                  value={values.payment_status}
                  required
                  onChange={(event) =>
                    setField(
                      "payment_status",
                      event.target.value as PaymentStatus,
                    )
                  }
                  aria-invalid={errors.payment_status ? true : undefined}
                  aria-describedby={
                    errors.payment_status
                      ? "payment_status-error"
                      : undefined
                  }
                  className={cn(
                    inputClass(Boolean(errors.payment_status)),
                    "appearance-none pr-10",
                  )}
                >
                  {PAYMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {paymentStatusLabels[status]}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden
                />
              </div>
              {errors.payment_status ? (
                <FieldError
                  id="payment_status-error"
                  message={errors.payment_status}
                />
              ) : null}
            </div>

            <TextField
              name="collection_amount"
              label="Collection amount (INR)"
              inputMode="decimal"
              value={values.collection_amount}
              onChange={onInputChange}
              error={errors.collection_amount}
              hint="Amount collected from the customer."
              leading={<IndianRupee className="size-4" aria-hidden />}
              placeholder="1200.00"
              required
            />

            <TextField
              name="driver_payable"
              label="Driver payable (INR)"
              inputMode="decimal"
              value={values.driver_payable}
              onChange={onInputChange}
              error={errors.driver_payable}
              hint="Amount promised to the driver. Enter 0 if none."
              leading={<IndianRupee className="size-4" aria-hidden />}
              placeholder="0.00"
              required
            />
          </FormSection>

          <FormSection
            icon={UserRound}
            title="Sender"
            description="Who is handing over the parcel."
          >
            <TextField
              name="sender_name"
              label="Sender name"
              value={values.sender_name}
              onChange={onInputChange}
              error={errors.sender_name}
              placeholder="Full name"
              autoComplete="off"
              maxLength={120}
              required
            />
            <TextField
              name="sender_phone"
              label="Sender phone"
              type="tel"
              inputMode="tel"
              value={values.sender_phone}
              onChange={onInputChange}
              error={errors.sender_phone}
              hint="Digits, spaces, +, -, and brackets are allowed."
              placeholder="98765 43210"
              autoComplete="off"
              maxLength={20}
              required
            />
          </FormSection>

          <FormSection
            icon={UserRound}
            title="Receiver"
            description="Who will collect the parcel at the destination."
          >
            <TextField
              name="receiver_name"
              label="Receiver name"
              value={values.receiver_name}
              onChange={onInputChange}
              error={errors.receiver_name}
              placeholder="Full name"
              autoComplete="off"
              maxLength={120}
              required
            />
            <TextField
              name="receiver_phone"
              label="Receiver phone"
              type="tel"
              inputMode="tel"
              value={values.receiver_phone}
              onChange={onInputChange}
              error={errors.receiver_phone}
              hint="Digits, spaces, +, -, and brackets are allowed."
              placeholder="98765 43210"
              autoComplete="off"
              maxLength={20}
              required
            />
          </FormSection>

          <FormSection
            icon={MapPin}
            title="Route and goods"
            description="Where the parcel is going and what it contains."
          >
            <TextField
              name="origin"
              label="From (city or office)"
              value={values.origin}
              onChange={onInputChange}
              error={errors.origin}
              placeholder="Indore"
              autoComplete="off"
              maxLength={120}
              required
            />
            <TextField
              name="destination"
              label="To (city or office)"
              value={values.destination}
              onChange={onInputChange}
              error={errors.destination}
              placeholder="Bhopal"
              autoComplete="off"
              maxLength={120}
              required
            />
            <div className="sm:col-span-2">
              <TextField
                name="goods_description"
                label="Goods description"
                value={values.goods_description}
                onChange={onInputChange}
                error={errors.goods_description}
                placeholder="Two cartons of garments"
                autoComplete="off"
                maxLength={200}
                required
              />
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
                placeholder="Internal note for this parcel, if any."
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
                  Visible to everyone who can open parcel records.
                </p>
              )}
            </div>
          </FormSection>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <CalendarDays className="size-4 text-navy-600" aria-hidden />
              <h2 className="text-sm font-semibold text-slate-900">
                Parcel summary
              </h2>
            </div>

            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-600">Collection</dt>
                <dd className="font-medium text-slate-900">
                  {values.collection_amount.trim() === ""
                    ? "—"
                    : formatInr(parseAmount(values.collection_amount))}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-slate-600">Driver payable</dt>
                <dd className="font-medium text-slate-900">
                  {values.driver_payable.trim() === ""
                    ? "—"
                    : formatInr(parseAmount(values.driver_payable))}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-slate-100 pt-2.5">
                <dt className="text-slate-600">Collection − driver payable</dt>
                <dd className="text-base font-semibold text-slate-900">
                  {hasAmounts ? formatInr(margin) : "—"}
                </dd>
              </div>
            </dl>

            <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-500 ring-1 ring-slate-200/70">
              Expenses and net profit are added in the accounting phase.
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
                  {isEdit ? "Save changes" : "Save parcel"}
                </>
              )}
            </button>

            <Link
              href={parcelId ? `/parcels/${parcelId}` : "/dashboard"}
              className="mt-2 flex h-10 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2"
            >
              Cancel
            </Link>

            <p className="mt-3 text-center text-xs leading-5 text-slate-500">
              {isEdit
                ? "The parcel number never changes."
                : "A unique parcel number is generated automatically when you save."}
            </p>
          </section>

          <div className="flex gap-2.5 rounded-xl bg-navy-950/[0.03] px-4 py-3 text-xs leading-5 text-slate-600 ring-1 ring-slate-200/70">
            <StickyNote
              className="mt-0.5 size-4 shrink-0 text-navy-600"
              aria-hidden
            />
            <p>
              Operators can create and edit parcels. Only the owner can archive,
              restore, or view the activity history.
            </p>
          </div>
        </aside>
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
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-navy-950 text-brand-400">
          <Icon className="size-4" aria-hidden />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-xs leading-5 text-slate-500">
            {description}
          </p>
        </div>
      </div>
      <div className="grid gap-4 px-5 py-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function TextField({
  name,
  label,
  error,
  hint,
  type = "text",
  inputMode,
  placeholder,
  value,
  onChange,
  autoComplete,
  maxLength,
  required = false,
  leading,
}: {
  name: string;
  label: string;
  error?: string;
  hint?: string;
  type?: "text" | "date" | "tel";
  inputMode?: "text" | "tel" | "decimal" | "numeric";
  placeholder?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
  maxLength?: number;
  required?: boolean;
  leading?: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="mb-1.5 block text-sm font-medium text-slate-800"
      >
        {label}
        {required ? (
          <span className="ml-0.5 text-red-600" aria-hidden>
            *
          </span>
        ) : null}
      </label>
      <div className="relative">
        {leading ? (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
            {leading}
          </span>
        ) : null}
        <input
          id={name}
          name={name}
          type={type}
          inputMode={inputMode}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          maxLength={maxLength}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error ? `${name}-error` : hint ? `${name}-hint` : undefined
          }
          className={cn(inputClass(Boolean(error)), leading ? "pl-10" : undefined)}
        />
      </div>
      {hint && !error ? (
        <p id={`${name}-hint`} className="mt-1.5 text-xs leading-5 text-slate-500">
          {hint}
        </p>
      ) : null}
      {error ? <FieldError id={`${name}-error`} message={error} /> : null}
    </div>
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
