import { MapPin, ChevronDown } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, LocationAnalyticsItem } from '../../types/analytics';

interface LocationAnalyticsChartProps {
  data: LocationAnalyticsItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  selectedMetric: string;
  onMetricChange: (metric: string) => void;
}

const METRIC_OPTIONS = [
  { key: 'gyms', label: 'Total Gyms' },
  { key: 'active_gyms', label: 'Active Gyms' },
  { key: 'providers', label: 'Total Providers' },
  { key: 'leads', label: 'Total Leads' },
  { key: 'converted_leads', label: 'Converted Leads' },
  { key: 'revenue', label: 'Estimated Revenue' },
];

export default function LocationAnalyticsChart({
  data,
  dateFilter,
  onDateFilterChange,
  selectedMetric,
  onMetricChange,
}: LocationAnalyticsChartProps) {
  const getMetricValue = (item: LocationAnalyticsItem) => {
    switch (selectedMetric) {
      case 'active_gyms':
        return item.activeGyms;
      case 'providers':
        return item.providers;
      case 'leads':
        return item.leads;
      case 'converted_leads':
        return item.convertedLeads;
      case 'revenue':
        return item.revenue;
      case 'gyms':
      default:
        return item.gyms;
    }
  };

  const isCurrency = selectedMetric === 'revenue';
  const maxVal = Math.max(...data.map(getMetricValue), 1);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Location-Based Regional Analytics
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Geographic performance distribution across cities and active districts
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Metric Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedMetric}
              onChange={(e) => onMetricChange(e.target.value)}
              className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-3 pr-7 py-1 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-[#00A389] cursor-pointer hover:border-slate-300"
            >
              {METRIC_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
        </div>
      </div>

      {/* Horizontal Ranked Bars */}
      <div className="space-y-3.5 py-2">
        {data.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 font-medium">
            No geographic data available for the selected filter.
          </div>
        ) : (
          data.slice(0, 7).map((item, idx) => {
            const val = getMetricValue(item);
            const percentage = Math.round((val / maxVal) * 100);

            return (
              <div key={idx} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-4 h-4 rounded-full bg-slate-100 text-slate-600 font-mono text-[9px] font-bold flex items-center justify-center">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-slate-800">{item.city}</span>
                    <span className="text-[10px] text-slate-400 hidden sm:inline">
                      ({item.gyms} gyms • {item.leads} leads)
                    </span>
                  </div>

                  <span className="font-black text-slate-900 text-sm">
                    {isCurrency ? `₹${val.toLocaleString('en-IN')}` : val.toLocaleString()}
                  </span>
                </div>

                {/* Bar */}
                <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#00A389] to-teal-400 transition-all duration-500"
                    style={{ width: `${Math.max(4, percentage)}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Footer Info */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
        <span>Showing top operational regions ranked by {METRIC_OPTIONS.find((m) => m.key === selectedMetric)?.label}</span>
        <span className="text-slate-600 font-bold">Kerala Regional Hub</span>
      </div>
    </div>
  );
}
