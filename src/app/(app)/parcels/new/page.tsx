import { ParcelForm } from "@/components/parcel-form";
import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { todayInIndia } from "@/lib/format";
import { PARCEL_ORIGIN } from "@/lib/parcels/schema";

export const metadata = {
  title: "New Parcel Entry",
};

export default async function NewParcelPage() {
  // The form's Server Action re-checks the profile; this guard also keeps the
  // page itself behind authentication.
  await requireProfile();

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="New Parcel Entry"
        description="Book a parcel into the daily register. The unique parcel number and booking date are generated when you save."
      />

      <ParcelForm
        mode="create"
        defaults={{
          booking_date: todayInIndia(),
          bill_number: "",
          sender_phone: "",
          origin: PARCEL_ORIGIN,
          destination: "",
          delivery_place: "",
          goods_description: "",
          collection_amount: "",
          payment_status: "pending",
          payment_mode: "",
          notes: "",
        }}
      />
    </>
  );
}
