export function GymsListSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Top 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-center space-x-4"
          >
            <div className="h-12 w-12 rounded-xl bg-slate-100 shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-7 w-16 bg-slate-200 rounded" />
              <div className="h-3.5 w-24 bg-slate-200 rounded" />
              <div className="h-3 w-32 bg-slate-100 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-8 w-24 bg-slate-100 rounded-xl" />
            ))}
          </div>
          <div className="h-8 w-20 bg-slate-100 rounded-xl" />
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="h-10 w-full sm:w-80 bg-slate-100 rounded-xl" />
          <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
            <div className="h-10 w-28 bg-slate-100 rounded-xl" />
            <div className="h-10 w-32 bg-slate-100 rounded-xl" />
          </div>
        </div>
      </div>

      {/* Gyms Table Placeholder */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="h-4 w-32 bg-slate-200 rounded" />
          <div className="h-4 w-20 bg-slate-200 rounded" />
        </div>

        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="p-4 flex items-center justify-between gap-4">
              <div className="flex items-center space-x-3.5 min-w-0">
                <div className="h-12 w-16 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-1.5 min-w-0">
                  <div className="h-4 w-40 bg-slate-200 rounded" />
                  <div className="h-3 w-56 bg-slate-100 rounded" />
                </div>
              </div>
              <div className="hidden md:block space-y-1">
                <div className="h-3.5 w-24 bg-slate-200 rounded" />
                <div className="h-3 w-32 bg-slate-100 rounded" />
              </div>
              <div className="hidden sm:block space-y-1">
                <div className="h-3.5 w-16 bg-slate-200 rounded" />
                <div className="h-3 w-20 bg-slate-100 rounded" />
              </div>
              <div className="h-6 w-20 bg-slate-100 rounded-full shrink-0" />
              <div className="flex items-center space-x-2 shrink-0">
                <div className="h-8 w-24 bg-slate-100 rounded-xl" />
                <div className="h-8 w-8 bg-slate-100 rounded-xl" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function GymDetailsSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Top Breadcrumb & Action bar */}
      <div className="flex items-center justify-between">
        <div className="h-4 w-36 bg-slate-200 rounded" />
        <div className="flex items-center space-x-2">
          <div className="h-8 w-28 bg-slate-200 rounded-xl" />
          <div className="h-8 w-28 bg-slate-200 rounded-xl" />
        </div>
      </div>

      {/* Hero Gym Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="h-8 w-56 bg-slate-200 rounded-lg" />
            <div className="h-6 w-20 bg-slate-100 rounded-full" />
          </div>
          <div className="h-4 w-80 bg-slate-100 rounded" />
        </div>
        <div className="flex items-center space-x-3 overflow-x-auto pb-1">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 w-28 rounded-xl bg-slate-200 shrink-0" />
          ))}
        </div>
      </div>

      {/* 2-Column Info Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Info & Pricing */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="h-5 w-36 bg-slate-200 rounded pb-2 border-b border-slate-100" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="flex justify-between py-1.5 border-b border-slate-50">
                <div className="h-3.5 w-24 bg-slate-100 rounded" />
                <div className="h-3.5 w-36 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Facilities & Holidays */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-3">
            <div className="flex justify-between items-center mb-2">
              <div className="h-5 w-28 bg-slate-200 rounded" />
              <div className="h-4 w-16 bg-slate-100 rounded" />
            </div>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-7 w-24 bg-slate-100 rounded-lg" />
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-3">
            <div className="h-5 w-28 bg-slate-200 rounded mb-2" />
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-10 bg-slate-50 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
