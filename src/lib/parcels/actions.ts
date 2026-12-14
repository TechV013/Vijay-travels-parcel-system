"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin, requireProfile } from "@/lib/auth/dal";
import { fieldErrorsFrom } from "@/lib/form";
import {
  parcelFormSchema,
  parseParcelId,
  readParcelForm,
} from "@/lib/parcels/schema";
import { withActor } from "@/lib/pg";

export type ParcelFormState =
  | {
      status: "error";
      message: string;
      fieldErrors: Record<string, string>;
    }
  | undefined;

export type ParcelActionState = { error: string } | undefined;

function formFailure(
  message: string,
  fieldErrors: Record<string, string> = {},
): ParcelFormState {
  return { status: "error", message, fieldErrors };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function createParcelAction(
  _previousState: ParcelFormState,
  formData: FormData,
): Promise<ParcelFormState> {
  const profile = await requireProfile();

  const parsed = parcelFormSchema.safeParse(readParcelForm(formData));

  if (!parsed.success) {
    return formFailure(
      "Check the highlighted fields and try again.",
      fieldErrorsFrom(parsed.error.issues),
    );
  }

  const data = parsed.data;
  let parcelId: number | undefined;

  try {
    const rows = await withActor(profile.id, (run) =>
      run<{ id: number }>(
        `INSERT INTO public.parcels (
           booking_date, sender_name, sender_phone, receiver_name,
           receiver_phone, origin, destination, goods_description,
           collection_amount, driver_payable, payment_status, notes,
           created_by, updated_by
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $13
         )
         RETURNING id`,
        [
          data.booking_date,
          data.sender_name,
          data.sender_phone,
          data.receiver_name,
          data.receiver_phone,
          data.origin,
          data.destination,
          data.goods_description,
          data.collection_amount,
          data.driver_payable,
          data.payment_status,
          data.notes,
          profile.id,
        ],
      ),
    );

    parcelId = rows[0]?.id;
  } catch (error) {
    console.error("Unable to create the parcel.", errorMessage(error));
    return formFailure("The parcel could not be saved. Please try again.");
  }

  if (!parcelId) {
    return formFailure("The parcel could not be saved. Please try again.");
  }

  revalidatePath("/parcels");
  revalidatePath("/dashboard");
  redirect(`/parcels/${parcelId}?created=1`);
}

export async function updateParcelAction(
  _previousState: ParcelFormState,
  formData: FormData,
): Promise<ParcelFormState> {
  const profile = await requireProfile();

  const parcelId = parseParcelId(formData.get("id"));

  if (!parcelId) {
    return formFailure("This parcel could not be found.");
  }

  const parsed = parcelFormSchema.safeParse(readParcelForm(formData));

  if (!parsed.success) {
    return formFailure(
      "Check the highlighted fields and try again.",
      fieldErrorsFrom(parsed.error.issues),
    );
  }

  const data = parsed.data;

  try {
    const existing = await withActor(profile.id, (run) =>
      run<{ id: number; archived_at: string | null }>(
        "SELECT id, archived_at FROM public.parcels WHERE id = $1",
        [parcelId],
      ),
    );

    if (existing.length === 0) {
      return formFailure("This parcel could not be found.");
    }

    if (existing[0].archived_at) {
      return formFailure(
        "This parcel is archived. Ask the owner to restore it before editing.",
      );
    }

    await withActor(profile.id, (run) =>
      run(
        `UPDATE public.parcels SET
           booking_date = $1,
           sender_name = $2,
           sender_phone = $3,
           receiver_name = $4,
           receiver_phone = $5,
           origin = $6,
           destination = $7,
           goods_description = $8,
           collection_amount = $9,
           driver_payable = $10,
           payment_status = $11,
           notes = $12,
           updated_by = $13
         WHERE id = $14`,
        [
          data.booking_date,
          data.sender_name,
          data.sender_phone,
          data.receiver_name,
          data.receiver_phone,
          data.origin,
          data.destination,
          data.goods_description,
          data.collection_amount,
          data.driver_payable,
          data.payment_status,
          data.notes,
          profile.id,
          parcelId,
        ],
      ),
    );
  } catch (error) {
    console.error("Unable to update the parcel.", errorMessage(error));
    return formFailure("The changes could not be saved. Please try again.");
  }

  revalidatePath(`/parcels/${parcelId}`);
  revalidatePath("/parcels");
  redirect(`/parcels/${parcelId}?updated=1`);
}

export async function archiveParcelAction(
  _previousState: ParcelActionState,
  formData: FormData,
): Promise<ParcelActionState> {
  return setParcelArchived(formData, true);
}

export async function restoreParcelAction(
  _previousState: ParcelActionState,
  formData: FormData,
): Promise<ParcelActionState> {
  return setParcelArchived(formData, false);
}

/**
 * Single place for archive state changes. `requireAdmin` runs here, not only
 * in the UI, and the database trigger enforces the same rule again.
 */
async function setParcelArchived(
  formData: FormData,
  archived: boolean,
): Promise<ParcelActionState> {
  const profile = await requireAdmin();
  const parcelId = parseParcelId(formData.get("id"));

  if (!parcelId) {
    return { error: "This parcel could not be found." };
  }

  let rows: { id: number }[];

  try {
    rows = await withActor(profile.id, (run) =>
      run<{ id: number }>(
        archived
          ? `UPDATE public.parcels
                SET archived_at = now(), archived_by = $1, updated_by = $1
              WHERE id = $2
              RETURNING id`
          : `UPDATE public.parcels
                SET archived_at = NULL, archived_by = NULL, updated_by = $1
              WHERE id = $2
              RETURNING id`,
        [profile.id, parcelId],
      ),
    );
  } catch (error) {
    console.error(
      "Unable to change the parcel archive state.",
      errorMessage(error),
    );
    return {
      error: archived
        ? "The parcel could not be archived. Please try again."
        : "The parcel could not be restored. Please try again.",
    };
  }

  if (rows.length === 0) {
    return { error: "This parcel could not be found." };
  }

  revalidatePath(`/parcels/${parcelId}`);
  revalidatePath("/parcels");
  revalidatePath("/dashboard");

  return undefined;
}
