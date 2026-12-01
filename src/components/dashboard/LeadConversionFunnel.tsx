import { Filter, CheckCircle2 } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, LeadJourneyStage } from '../../types/analytics';

interface LeadConversionFunnelProps {
  stages: LeadJourneyStage[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function LeadConversionFunnel({
  stages,
  dateFilter,
  onDateFilterChange,
}: LeadConversionFunnelProps) {
  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
            <Filter className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Lead Conversion Journey
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Inquiry qualification pipeline & walk-in membership conversion
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Horizontal Status Journey / Funnel Bars */}
      <div className="space-y-4 py-2">
        {stages.map((stage, idx) => {
          const color =
            idx === 0
              ? 'bg-slate-900 text-white'
              : idx === 1
              ? 'bg-[#00A389] text-white'
              : 'bg-emerald-500 text-white';

          const trackColor =
            idx === 0
              ? 'bg-slate-100'
              : idx === 1
              ? 'bg-[#00A389]/10'
              : 'bg-emerald-50';

          return (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-800 flex items-center space-x-1.5">
                  <span className="w-5 h-5 rounded-md bg-slate-100 text-slate-600 font-mono text-[10px] flex items-center justify-center font-bold">
                    0{idx + 1}
                  </span>
                  <span>{stage.stage}</span>
                </span>
                <div className="flex items-center space-x-2">
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    {stage.count} leads
                  </span>
                  <span className="text-[11px] font-black text-[#00A389] bg-teal-50 px-2 py-0.5 rounded-full border border-teal-100">
                    {stage.percentage}%
                  </span>
                </div>
              </div>

              {/* Progress Track */}
              <div className={`w-full h-3 rounded-full ${trackColor} overflow-hidden`}>
                <div
                  className={`h-full rounded-full transition-all duration-500 ${color}`}
                  style={{ width: `${Math.max(4, stage.percentage)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Conversion Insight Box */}
      <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2 text-slate-600">
          <CheckCircle2 className="h-4 w-4 text-[#00A389] shrink-0" />
          <span>
            Overall Conversion Velocity:{' '}
            <strong className="text-slate-900 font-extrabold">
              {stages[stages.length - 1]?.percentage || 0}%
            </strong>
          </span>
        </div>
        <span className="text-[10px] text-slate-400 font-semibold hidden sm:inline">
          Inflow to paying customers
        </span>
      </div>
    </div>
  );
}
