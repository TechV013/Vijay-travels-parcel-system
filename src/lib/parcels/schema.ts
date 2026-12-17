import { z } from "zod";

import { moneyInput, optionalNotes, requiredText, trimText } from "@/lib/form";
import { parsePositiveId } from "@/lib/id";
import type { PaymentMode, PaymentStatus } from "@/lib/db/types";

export const PAYMENT_STATUSES = [
  "paid",
  "pending",
] as const satisfies readonly PaymentStatus[];

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Pending",
};

export const PAYMENT_MODES = [
  "cash",
  "upi",
] as const satisfies readonly PaymentMode[];

export const paymentModeLabels: Record<PaymentMode, string> = {
  cash: "Cash",
  upi: "UPI",
};

/** Fixed Agra routes. Dropdown shows the full label; the stored destination is the city. */
export const PARCEL_ORIGIN = "Agra" as const;

export const PARCEL_DESTINATIONS = [
  "Chandigarh",
  "Amritsar",
  "Ganganagar",
  "Vijaynagar",
  "Bhilwara",
  "Pilani",
] as const;

export type ParcelDestination = (typeof PARCEL_DESTINATIONS)[number];

export function parcelRouteLabel(destination: string): string {
  return `${PARCEL_ORIGIN} → ${destination}`;
}

function phoneNumber(label: string) {
  return z.preprocess(
    trimText,
    z
      .string({ error: `Enter ${label}.` })
      .min(6, { error: `Enter a full ${label}.` })
      .max(20, { error: `Keep ${label} to 20 characters or fewer.` })
      .regex(/^[0-9+() -]+$/, {
        error: `Use only digits, spaces, +, -, and brackets in the ${label}.`,
      })
      .refine((value) => (value.match(/[0-9]/g)?.length ?? 0) >= 6, {
        error: `Enter a full ${label}.`,
      }),
  );
}

const bookingDate = z.preprocess(
  trimText,
  z.iso.date({ error: "Choose a valid booking date." }),
);

const notes = optionalNotes(500);

export const parcelFormSchema = z.object({
  booking_date: bookingDate,
  bill_number: requiredText("the bill number", 60),
  sender_phone: phoneNumber("phone number"),
  origin: z.preprocess(
    trimText,
    z.literal(PARCEL_ORIGIN, {
      error: `Starting city must be ${PARCEL_ORIGIN}.`,
    }),
  ),
  destination: z.preprocess(
    trimText,
    z
      .string({ error: "Choose a destination." })
      .min(2, { error: "Choose a destination." })
      .max(120, { error: "Destination is too long." }),
  ),
  delivery_place: z.preprocess(
    trimText,
    z
      .string()
      .max(120, { error: "Delivery place must be 120 characters or fewer." })
      .optional()
      .transform((value) => value ?? ""),
  ),
  goods_description: requiredText("the goods description", 200),
  collection_amount: moneyInput("the collection amount"),
  payment_status: z.enum(PAYMENT_STATUSES, {
    error: "Choose a payment status.",
  }),
  payment_mode: z.enum(PAYMENT_MODES, {
    error: "Choose a payment mode (Cash or UPI).",
  }),
  notes,
});

export type ParcelFormValues = z.infer<typeof parcelFormSchema>;

export function readParcelForm(formData: FormData): ParcelFormValues {
  return {
    booking_date: formData.get("booking_date"),
    bill_number: formData.get("bill_number"),
    sender_phone: formData.get("sender_phone"),
    origin: formData.get("origin"),
    destination: formData.get("destination"),
    delivery_place: formData.get("delivery_place"),
    goods_description: formData.get("goods_description"),
    collection_amount: formData.get("collection_amount"),
    payment_status: formData.get("payment_status"),
    payment_mode: formData.get("payment_mode"),
    notes: formData.get("notes"),
  } as unknown as ParcelFormValues;
}

export function parseParcelId(value: string): number | null {
  return parsePositiveId(value);
}

export function isKnownDestination(value: string): boolean {
  return (PARCEL_DESTINATIONS as readonly string[]).includes(value);
}
