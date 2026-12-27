export function KpiSkeletonGrid({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="cs-card p-5 space-y-3">
          <div className="flex justify-between items-start">
            <div className="space-y-2 w-2/3">
              <div className="cs-skeleton h-3 w-24" />
              <div className="cs-skeleton h-8 w-20" />
            </div>
            <div className="cs-skeleton h-10 w-10 rounded-xl" />
          </div>
          <div className="cs-skeleton h-3 w-36" />
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton({ height = 'h-72' }) {
  return (
    <div className={`cs-card p-5 ${height} flex flex-col gap-3`}>
      <div className="cs-skeleton h-4 w-44" />
      <div className="cs-skeleton h-3 w-64" />
      <div className="flex-1 cs-skeleton rounded-xl mt-2" />
    </div>
  );
}

export function TableSkeleton({ rows = 5 }) {
  return (
    <div className="cs-card p-5 space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 py-2 border-b border-slate-800/60 last:border-0">
          <div className="cs-skeleton h-4 w-24" />
          <div className="cs-skeleton h-4 flex-1" />
          <div className="cs-skeleton h-5 w-20 rounded-full" />
          <div className="cs-skeleton h-5 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}
