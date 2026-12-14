import type { LucideIcon } from "lucide-react";

export function PhasePlaceholder({
  icon: Icon,
  title,
  description,
  planned,
  note,
  badge = "Coming in a later phase",
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  planned: string[];
  note?: string;
  badge?: string;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-4 border-b border-slate-100 bg-slate-50/70 px-5 py-6 sm:flex-row sm:items-start sm:px-6">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy-950 text-brand-400 shadow-sm">
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-500/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-navy-800 ring-1 ring-brand-500/25">
            {badge}
          </span>
          <h2 className="mt-2 text-lg font-semibold tracking-tight text-slate-900">
            {title}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">
            {description}
          </p>
        </div>
      </div>

      <div className="px-5 py-6 sm:px-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500">
          What this screen will do
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {planned.map((item) => (
            <li key={item} className="flex gap-2.5 text-sm leading-6 text-slate-700">
              <span
                aria-hidden
                className="mt-[9px] size-1.5 shrink-0 rounded-full bg-brand-500"
              />
              {item}
            </li>
          ))}
        </ul>

        {note ? (
          <p className="mt-6 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900 ring-1 ring-amber-200/70">
            {note}
          </p>
        ) : null}
      </div>
    </section>
  );
}
