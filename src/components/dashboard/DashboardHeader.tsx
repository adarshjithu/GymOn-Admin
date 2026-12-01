import { Calendar, RefreshCw, RotateCcw, Clock } from 'lucide-react';

interface DashboardHeaderProps {
  currentDateText?: string;
  lastUpdatedText: string;
  isRefreshing: boolean;
  onRefresh: () => void;
  onResetAllFilters: () => void;
}

export default function DashboardHeader({
  currentDateText,
  lastUpdatedText,
  isRefreshing,
  onRefresh,
  onResetAllFilters,
}: DashboardHeaderProps) {
  const displayDate =
    currentDateText ||
    new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      {/* Title & Subtitle */}
      <div>
        <div className="flex items-center space-x-2">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Dashboard Overview
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/20 uppercase tracking-wider">
            Live Analytics
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
          Monitor and manage your platform performance.
        </p>
      </div>

      {/* Date, Status & Action Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Current Date Pill */}
        <div className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
          <Calendar className="h-3.5 w-3.5 text-slate-500" />
          <span>{displayDate}</span>
        </div>

        {/* Last Updated Timestamp */}
        <div className="hidden sm:inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] font-medium text-slate-400">
          <Clock className="h-3 w-3 text-slate-400" />
          <span>{lastUpdatedText}</span>
        </div>

        {/* Reset All Filters Button */}
        <button
          onClick={onResetAllFilters}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-50 cursor-pointer shadow-2xs transition-colors"
          title="Restore every dashboard section to default filter"
        >
          <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
          <span>Reset All Filters</span>
        </button>

        {/* Refresh Dashboard Button */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs cursor-pointer transition-colors disabled:opacity-60"
          title="Refresh real-time statistics"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>{isRefreshing ? 'Refreshing...' : 'Refresh Dashboard'}</span>
        </button>
      </div>
    </div>
  );
}
