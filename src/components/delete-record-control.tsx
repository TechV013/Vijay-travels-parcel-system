"use client";

import { useActionState, useState } from "react";
import { CircleAlert, LoaderCircle, Trash2, TriangleAlert } from "lucide-react";

type DeleteState = { error: string } | undefined;
type DeleteAction = (state: DeleteState, formData: FormData) => Promise<DeleteState>;

export function DeleteRecordControl({
  id,
  noun,
  action,
}: {
  id: number;
  noun: "parcel" | "expense";
  action: DeleteAction;
}) {
  const [state, formAction, pending] = useActionState<DeleteState, FormData>(action, undefined);
  const [confirming, setConfirming] = useState(false);
  const label = `Delete ${noun}`;

  return (
    <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Trash2 className="size-4 text-rose-600" aria-hidden />
        {label}
      </h2>

      {!confirming ? (
        <>
          <p className="mt-2 text-xs leading-5 text-slate-600">
            Permanently delete this {noun} record. This cannot be undone. (Use Archive instead if you may need it later.)
          </p>
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3 text-sm font-medium text-rose-800 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
          >
            <Trash2 className="size-4" aria-hidden />
            {label}
          </button>
        </>
      ) : (
        <form action={formAction} className="mt-2">
          <input type="hidden" name="id" value={id} />
          <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2.5 text-xs leading-5 text-rose-900 ring-1 ring-rose-200/70">
            <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Delete this {noun} permanently? This cannot be undone.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              disabled={pending}
              className="flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-3 text-sm font-semibold text-white transition hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Trash2 className="size-4" aria-hidden />}
              {pending ? "Deleting..." : "Yes, delete"}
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
      )}

      {state?.error ? (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-xs font-medium leading-5 text-red-700">
          <CircleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
