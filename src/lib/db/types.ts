/**
 * TypeScript shapes for the Neon tables the application touches.
 *
 * These mirror the schema built by `migrate.js`. Dates and timestamps stay as
 * strings because `src/lib/pg.ts` parses them that way.
 */

export type UserRole = "admin" | "operator";

export type PaymentStatus = "paid" | "pending";

export type PaymentMode = "cash" | "upi";

export type ExpenseCategory =
  | "fuel"
  | "driver_advance"
  | "maintenance"
  | "toll_parking"
  | "loading_unloading"
  | "office"
  | "other";

export type ProfileRow = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ParcelRow = {
  id: number;
  parcel_number: string;
  booking_date: string;
  bill_number: string;
  sender_phone: string;
  origin: string;
  destination: string;
  delivery_place: string | null;
  goods_description: string;
  collection_amount: number;
  payment_status: PaymentStatus;
  payment_mode: PaymentMode | null;
  notes: string | null;
  archived_at: string | null;
  archived_by: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};

export type ActivityLogRow = {
  id: number;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  created_at: string;
};

export type ExpenseRow = {
  id: number;
  expense_date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
  notes: string | null;
  archived_at: string | null;
  archived_by: string | null;
  created_by: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
};
