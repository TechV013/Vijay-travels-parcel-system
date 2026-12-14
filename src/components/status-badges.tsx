import { paymentStatusLabels } from "@/lib/parcels/schema";
import type { PaymentStatus } from "@/lib/db/types";

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={
        status === "paid"
          ? "rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-800 ring-1 ring-emerald-200"
          : "rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-amber-900 ring-1 ring-amber-200"
      }
    >
      {paymentStatusLabels[status]}
    </span>
  );
}

export function ArchivedBadge() {
  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-600 ring-1 ring-slate-200">
      Archived
    </span>
  );
}
