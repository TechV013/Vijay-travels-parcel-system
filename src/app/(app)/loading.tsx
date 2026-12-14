export default function AppLoading() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="animate-pulse space-y-6"
    >
      <div className="space-y-2">
        <div className="h-3 w-20 rounded bg-slate-200" />
        <div className="h-8 w-56 rounded-lg bg-slate-200" />
        <div className="h-4 w-full max-w-xl rounded bg-slate-200/70" />
      </div>
      <div className="h-40 rounded-2xl bg-slate-200/70" />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="h-52 rounded-2xl bg-slate-200/70" />
        <div className="h-52 rounded-2xl bg-slate-200/70" />
      </div>
    </div>
  );
}
