"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAdmin, requireProfile } from "@/lib/auth/dal";
import { fieldErrorsFrom } from "@/lib/form";
import {
  isKnownDestination,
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
  if (!isKnownDestination(data.destination)) {
    return formFailure("Choose a destination from the route list.", {
      destination: "Choose a route from the list.",
    });
  }

  let parcelId: number | undefined;

  try {
    const rows = await withActor(profile.id, (run) =>
      run<{ id: number }>(
        `INSERT INTO public.parcels (
           booking_date, bill_number, sender_phone,
           origin, destination, delivery_place, goods_description,
           collection_amount, payment_status, payment_mode, notes,
           created_by, updated_by
         ) VALUES (
           $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $12
         )
         RETURNING id`,
        [
          data.booking_date,
          data.bill_number,
          data.sender_phone,
          data.origin,
          data.destination,
          data.delivery_place || null,
          data.goods_description,
          data.collection_amount,
          data.payment_status,
          data.payment_mode,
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
  const profile = await requireAdmin();

  const rawId = formData.get("id");
  const parcelId = typeof rawId === "string" ? parseParcelId(rawId) : null;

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
      run<{ id: number; archived_at: string | null; destination: string }>(
        "SELECT id, archived_at, destination FROM public.parcels WHERE id = $1",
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

    // Allow saving legacy rows whose destination predates the fixed route list.
    if (
      !isKnownDestination(data.destination) &&
      data.destination !== existing[0].destination
    ) {
      return formFailure("Choose a destination from the route list.", {
        destination: "Choose a route from the list.",
      });
    }

    await withActor(profile.id, (run) =>
      run(
        `UPDATE public.parcels
         SET booking_date = $1,
             bill_number = $2,
             sender_phone = $3,
             origin = $4,
             destination = $5,
             delivery_place = $6,
             goods_description = $7,
             collection_amount = $8,
             payment_status = $9,
             payment_mode = $10,
             notes = $11,
             updated_by = $12,
             updated_at = NOW()
         WHERE id = $13
         RETURNING id`,
        [
          data.booking_date,
          data.bill_number,
          data.sender_phone,
          data.origin,
          data.destination,
          data.delivery_place || null,
          data.goods_description,
          data.collection_amount,
          data.payment_status,
          data.payment_mode,
          data.notes,
          profile.id,
          parcelId,
        ],
      ),
    );
  } catch (error) {
    console.error(
      `Unable to update parcel ${parcelId}.`,
      errorMessage(error),
    );
    return formFailure("The parcel could not be saved. Please try again.");
  }

  revalidatePath("/parcels");
  revalidatePath(`/parcels/${parcelId}`);
  revalidatePath("/dashboard");
  redirect(`/parcels/${parcelId}?updated=1`);
}

export async function archiveParcelAction(
  _previousState: ParcelActionState,
  formData: FormData,
): Promise<ParcelActionState> {
  const profile = await requireAdmin();
  const rawId = formData.get("id");
  const parcelId = typeof rawId === "string" ? parseParcelId(rawId) : null;

  if (!parcelId) {
    return { error: "This parcel could not be found." };
  }

  try {
    await withActor(profile.id, (run) =>
      run(
        `UPDATE public.parcels
         SET archived_at = now(),
             archived_by = $1,
             updated_by = $1
         WHERE id = $2
           AND archived_at IS NULL`,
        [profile.id, parcelId],
      ),
    );
  } catch (error) {
    console.error(
      `Unable to archive parcel ${parcelId}.`,
      errorMessage(error),
    );
    return { error: "The parcel could not be archived. Please try again." };
  }

  revalidatePath("/parcels");
  revalidatePath(`/parcels/${parcelId}`);
  revalidatePath("/dashboard");
  redirect(`/parcels/${parcelId}?archived=1`);
}

export async function restoreParcelAction(
  _previousState: ParcelActionState,
  formData: FormData,
): Promise<ParcelActionState> {
  const profile = await requireAdmin();
  const rawId = formData.get("id");
  const parcelId = typeof rawId === "string" ? parseParcelId(rawId) : null;

  if (!parcelId) {
    return { error: "This parcel could not be found." };
  }

  try {
    await withActor(profile.id, (run) =>
      run(
        `UPDATE public.parcels
         SET archived_at = NULL,
             archived_by = NULL,
             updated_by = $1
         WHERE id = $2
           AND archived_at IS NOT NULL`,
        [profile.id, parcelId],
      ),
    );
  } catch (error) {
    console.error(
      `Unable to restore parcel ${parcelId}.`,
      errorMessage(error),
    );
    return { error: "The parcel could not be restored. Please try again." };
  }

  revalidatePath("/parcels");
  revalidatePath(`/parcels/${parcelId}`);
  revalidatePath("/dashboard");
  redirect(`/parcels/${parcelId}?restored=1`);
}



export async function deleteParcelAction(
  _previousState: ParcelActionState,
  formData: FormData,
): Promise<ParcelActionState> {
  const profile = await requireAdmin();
  const rawId = formData.get("id");
  const parcelId = typeof rawId === "string" ? parseParcelId(rawId) : null;

  if (!parcelId) {
    return { error: "This parcel could not be found." };
  }

  try {
    await withActor(profile.id, (run) =>
      run(
        `DELETE FROM public.parcels WHERE id = $1`,
        [parcelId],
      ),
    );
  } catch (error) {
    console.error(
      `Unable to delete parcel ${parcelId}.`,
      errorMessage(error),
    );
    return { error: "The parcel could not be deleted. Please try again." };
  }

  revalidatePath("/parcels");
  revalidatePath("/dashboard");
  redirect("/parcels?deleted=1");
}
