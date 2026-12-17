import Link from "next/link";
import { notFound } from "next/navigation";
import { Archive } from "lucide-react";

import { PageHeader } from "@/components/page-header";
import { ParcelForm } from "@/components/parcel-form";
import { requireAdmin } from "@/lib/auth/dal";
import { parseParcelId } from "@/lib/parcels/schema";
import { query } from "@/lib/pg";
import type { ParcelRow } from "@/lib/db/types";

export const metadata = {
  title: "Edit parcel",
};

export default async function EditParcelPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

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

  if (parcel.archived_at) {
    return (
      <>
        <PageHeader
          eyebrow="Parcel record"
          title={`Parcel ${parcel.parcel_number}`}
          description="Archived parcels cannot be edited."
        />

        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="flex items-start gap-2">
            <Archive className="mt-0.5 size-4 shrink-0" aria-hidden />
            This parcel is archived. Ask the owner to restore it before making
            any changes.
          </p>
          <Link
            href={`/parcels/${parcel.id}`}
            className="mt-4 inline-flex h-10 items-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-medium text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
          >
            Back to parcel
          </Link>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Parcel record"
        title={`Edit parcel ${parcel.parcel_number}`}
        description="Update the parcel details. The parcel number and creation date never change."
      />

      <ParcelForm
        mode="edit"
        parcelId={parcel.id}
        legacyDestination={parcel.destination}
        defaults={{
          booking_date: parcel.booking_date,
          bill_number: parcel.bill_number,
          sender_phone: parcel.sender_phone,
          origin: parcel.origin || "Agra",
          destination: parcel.destination,
          delivery_place: parcel.delivery_place ?? "",
          goods_description: parcel.goods_description,
          collection_amount: parcel.collection_amount.toFixed(2),
          payment_status: parcel.payment_status,
          payment_mode: parcel.payment_mode ?? "",
          notes: parcel.notes ?? "",
        }}
      />
    </>
  );
}
