export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Top Header Placeholder */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-48 bg-slate-200 rounded-lg" />
          <div className="h-4 w-72 bg-slate-100 rounded-md" />
        </div>
        <div className="h-10 w-36 bg-slate-200 rounded-xl" />
      </div>

      {/* 4 Metric KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-center justify-between"
          >
            <div className="space-y-2">
              <div className="h-3.5 w-24 bg-slate-100 rounded" />
              <div className="h-8 w-20 bg-slate-200 rounded-md" />
              <div className="h-3 w-32 bg-slate-100 rounded" />
            </div>
            <div className="h-12 w-12 rounded-xl bg-slate-100 shrink-0" />
          </div>
        ))}
      </div>

      {/* Main Content Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (8 cols): Recent Gyms & Approvals */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="space-y-1.5">
                <div className="h-5 w-40 bg-slate-200 rounded" />
                <div className="h-3.5 w-56 bg-slate-100 rounded" />
              </div>
              <div className="h-8 w-24 bg-slate-100 rounded-lg" />
            </div>

            <div className="divide-y divide-slate-100">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center space-x-3.5">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 shrink-0" />
                    <div className="space-y-1.5">
                      <div className="h-4 w-36 bg-slate-200 rounded" />
                      <div className="h-3 w-48 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <div className="h-6 w-20 bg-slate-100 rounded-full" />
                    <div className="h-8 w-20 bg-slate-200 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right (4 cols): Providers & Lead Activity */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="h-5 w-32 bg-slate-200 rounded" />
              <div className="h-4 w-16 bg-slate-100 rounded" />
            </div>

            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl flex items-center justify-between"
                >
                  <div className="flex items-center space-x-3">
                    <div className="h-9 w-9 rounded-full bg-slate-200 shrink-0" />
                    <div className="space-y-1">
                      <div className="h-3.5 w-28 bg-slate-200 rounded" />
                      <div className="h-3 w-20 bg-slate-100 rounded" />
                    </div>
                  </div>
                  <div className="h-6 w-16 bg-slate-200 rounded-full" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
