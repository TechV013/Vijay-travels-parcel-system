import { z } from "zod";

import { moneyInput, optionalNotes, requiredText, trimText } from "@/lib/form";
import { parsePositiveId } from "@/lib/id";
import type { PaymentStatus } from "@/lib/db/types";

export const PAYMENT_STATUSES = [
  "paid",
  "pending",
] as const satisfies readonly PaymentStatus[];

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  paid: "Paid",
  pending: "Pending",
};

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
  sender_name: requiredText("the sender name", 120),
  sender_phone: phoneNumber("sender phone number"),
  receiver_name: requiredText("the receiver name", 120),
  receiver_phone: phoneNumber("receiver phone number"),
  origin: requiredText("the starting city or office", 120),
  destination: requiredText("the destination city or office", 120),
  goods_description: requiredText("the goods description", 200),
  collection_amount: moneyInput("the collection amount"),
  driver_payable: moneyInput("the driver payable"),
  payment_status: z.enum(PAYMENT_STATUSES, {
    error: "Choose a payment status.",
  }),
  notes,
});

export type ParcelFormInput = z.output<typeof parcelFormSchema>;

/** Extracts the required form fields from a FormData instance. */
export function readParcelForm(formData: FormData) {
  return {
    booking_date: formData.get("booking_date"),
    sender_name: formData.get("sender_name"),
    sender_phone: formData.get("sender_phone"),
    receiver_name: formData.get("receiver_name"),
    receiver_phone: formData.get("receiver_phone"),
    origin: formData.get("origin"),
    destination: formData.get("destination"),
    goods_description: formData.get("goods_description"),
    collection_amount: formData.get("collection_amount"),
    driver_payable: formData.get("driver_payable"),
    payment_status: formData.get("payment_status"),
    notes: formData.get("notes"),
  };
}

/** Parses a positive database id from a route param or hidden form field. */
export function parseParcelId(value: unknown): number | null {
  return parsePositiveId(value);
}

