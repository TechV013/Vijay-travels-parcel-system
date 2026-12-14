"use client";

import { useEffect, useRef, useActionState, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  CircleAlert,
  LoaderCircle,
  TriangleAlert,
} from "lucide-react";

export type ArchiveActionState = { error: string } | undefined;

export type ArchiveAction = (
  state: ArchiveActionState,
  formData: FormData,
) => Promise<ArchiveActionState>;

/**
 * Owner-only archive and restore controls, shared by parcels and expenses.
 * Both actions re-check the admin role on the server.
 */
export function ArchiveControls({
  id,
  isArchived,
  noun,
  archiveAction,
  restoreAction,
}: {
  id: number;
  isArchived: boolean;
  noun: "parcel" | "expense";
  archiveAction: ArchiveAction;
  restoreAction: ArchiveAction;
}) {
  const [archiveState, archive, archiving] = useActionState<
    ArchiveActionState,
    FormData
  >(archiveAction, undefined);
  const [restoreState, restore, restoring] = useActionState<
    ArchiveActionState,
    FormData
  >(restoreAction, undefined);

  const [isConfirming, setConfirming] = useState(false);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const pending = archiving || restoring;
  const error = archiveState?.error ?? restoreState?.error;

  // A completed archive/restore re-renders this component in place. Drop the
  // confirmation step when the archived state flips, otherwise a restored
  // record immediately shows the "Yes, archive" prompt again. Adjusting state
  // during render is React's recommended alternative to a reset effect.
  const [archivedSnapshot, setArchivedSnapshot] = useState(isArchived);
  if (archivedSnapshot !== isArchived) {
    setArchivedSnapshot(isArchived);
    if (isConfirming) {
      setConfirming(false);
    }
  }

  useEffect(() => {
    if (isConfirming) {
      confirmButtonRef.current?.focus();
    }
  }, [isConfirming]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Archive className="size-4 text-navy-600" aria-hidden />
        Owner controls
      </h2>

      {isArchived ? (
        <>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            This {noun} is archived. Restoring puts it back in the active
            register without changing any of its details.
          </p>
          <form action={restore} className="mt-3">
            <input type="hidden" name="id" value={id} />
            <button
              type="submit"
              disabled={pending}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-navy-950 px-3 text-sm font-semibold text-white transition hover:bg-navy-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {restoring ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <ArchiveRestore className="size-4" aria-hidden />
              )}
              {restoring ? "Restoring…" : `Restore ${noun}`}
            </button>
          </form>
        </>
      ) : isConfirming ? (
        <form action={archive} className="mt-2">
          <input type="hidden" name="id" value={id} />
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900 ring-1 ring-amber-200/70">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Archive this {noun}? It leaves the active register but stays in the
            records, and only you can restore it.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              ref={confirmButtonRef}
              disabled={pending}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-amber-600 px-3 text-sm font-semibold text-white transition hover:bg-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {archiving ? (
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
              ) : (
                <Archive className="size-4" aria-hidden />
              )}
              {archiving ? "Archiving…" : "Yes, archive"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirming(false)}
              className="flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Archiving hides the {noun} from the active register. Nothing is
            deleted, and you can restore it at any time.
          </p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 text-sm font-medium text-amber-900 transition hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2"
          >
            <Archive className="size-4" aria-hidden />
            Archive {noun}
          </button>
        </>
      )}

      {error ? (
        <p
          role="alert"
          className="mt-3 flex items-start gap-1.5 text-xs font-medium leading-5 text-red-700"
        >
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      ) : null}
    </div>
  );
}
