import { ParcelForm } from "@/components/parcel-form";
import { PageHeader } from "@/components/page-header";
import { requireProfile } from "@/lib/auth/dal";
import { todayInIndia } from "@/lib/format";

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
          sender_name: "",
          sender_phone: "",
          receiver_name: "",
          receiver_phone: "",
          origin: "",
          destination: "",
          goods_description: "",
          collection_amount: "",
          driver_payable: "0",
          payment_status: "pending",
          notes: "",
        }}
      />
    </>
  );
}
