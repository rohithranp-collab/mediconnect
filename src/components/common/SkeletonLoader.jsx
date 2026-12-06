export function CardSkeleton({ count = 3, columns = 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3' }) {
  return (
    <div className={`grid ${columns} gap-5`} role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-4 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-slate-200/80 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/3 rounded-md bg-slate-200/80" />
              <div className="h-2.5 w-1/2 rounded-md bg-slate-100" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full rounded-md bg-slate-100" />
            <div className="h-3 w-5/6 rounded-md bg-slate-100" />
          </div>
          <div className="pt-2 flex items-center justify-between">
            <div className="h-7 w-24 rounded-lg bg-slate-100" />
            <div className="h-8 w-28 rounded-xl bg-slate-200/70" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FeedSkeleton({ count = 2 }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading clinical feed">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl bg-white border border-slate-200/80 p-5 space-y-4 animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-200/80" />
            <div className="space-y-2 flex-1">
              <div className="h-3.5 w-44 rounded bg-slate-200/80" />
              <div className="h-2.5 w-64 rounded bg-slate-100" />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-11/12 rounded bg-slate-100" />
            <div className="h-3 w-3/4 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
