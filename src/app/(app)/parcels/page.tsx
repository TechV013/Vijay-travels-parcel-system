import { PageHeader } from "@/components/page-header";
import { ParcelRegister } from "@/components/parcel-register";
import { requireProfile } from "@/lib/auth/dal";
import {
  PARCEL_REGISTER_PAGE_SIZE,
  parseParcelRegisterFilters,
  parcelSearchTerm,
  type ParcelSearchParams,
} from "@/lib/parcels/register";
import { query } from "@/lib/pg";
import type { ParcelRow } from "@/lib/db/types";

export const metadata = {
  title: "All Parcel Records",
};

const SEARCH_COLUMNS = [
  "parcel_number",
  "sender_name",
  "sender_phone",
  "receiver_name",
  "receiver_phone",
  "origin",
  "destination",
  "goods_description",
] as const;

export default async function ParcelsPage({
  searchParams,
}: {
  searchParams: Promise<ParcelSearchParams>;
}) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const filters = parseParcelRegisterFilters(await searchParams, isAdmin);
  const searchTerm = parcelSearchTerm(filters.q);

  function buildWhere() {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.view === "active") {
      conditions.push("archived_at IS NULL");
    } else if (filters.view === "archived") {
      conditions.push("archived_at IS NOT NULL");
    }

    if (filters.status !== "all") {
      params.push(filters.status);
      conditions.push(`payment_status = $${params.length}`);
    }

    if (filters.from) {
      params.push(filters.from);
      conditions.push(`booking_date >= $${params.length}`);
    }

    if (filters.to) {
      params.push(filters.to);
      conditions.push(`booking_date <= $${params.length}`);
    }

    if (searchTerm) {
      params.push(`%${searchTerm}%`);
      const placeholder = `$${params.length}`;
      conditions.push(
        `(${SEARCH_COLUMNS.map((column) => `${column} ILIKE ${placeholder}`).join(" OR ")})`,
      );
    }

    return {
      where: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
      params,
    };
  }

  async function loadPage(page: number) {
    const { where, params } = buildWhere();
    const start = (page - 1) * PARCEL_REGISTER_PAGE_SIZE;

    try {
      const [rows, countRows] = await Promise.all([
        query<ParcelRow>(
          `SELECT * FROM public.parcels ${where}
            ORDER BY booking_date DESC, id DESC
            LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, PARCEL_REGISTER_PAGE_SIZE, start],
        ),
        query<{ count: number }>(
          `SELECT count(*)::int AS count FROM public.parcels ${where}`,
          params,
        ),
      ]);

      return { rows, total: countRows[0]?.count ?? 0 };
    } catch (error) {
      console.error(
        "Unable to load parcel records.",
        error instanceof Error ? error.message : error,
      );
      throw new Error("Unable to load parcel records.");
    }
  }

  const firstPage = await loadPage(filters.page);
  let rows = firstPage.rows;
  const total = firstPage.total;
  let page = filters.page;
  const lastPage = Math.max(
    1,
    Math.ceil(total / PARCEL_REGISTER_PAGE_SIZE),
  );

  // A bookmarked page can outlive the rows that filled it. Show the last real
  // page instead of an empty register.
  if (total > 0 && page > lastPage) {
    const lastPageResult = await loadPage(lastPage);
    rows = lastPageResult.rows;
    page = lastPage;
  }

  const effectiveFilters =
    page === filters.page ? filters : { ...filters, page };

  return (
    <>
      <PageHeader
        eyebrow="Operations"
        title="All Parcel Records"
        description="Search the daily register by parcel number, sender, receiver, phone, route, payment, or booking date. Open any record to review or update it."
      />

      <ParcelRegister
        rows={rows}
        total={total}
        page={page}
        filters={effectiveFilters}
        isAdmin={isAdmin}
      />
    </>
  );
}
