import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dumbbell, ArrowRight, ChevronDown } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, TopGymItem } from '../../types/analytics';

interface TopGymsTableProps {
  data: TopGymItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function TopGymsTable({
  data,
  dateFilter,
  onDateFilterChange,
}: TopGymsTableProps) {
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState<'leads' | 'conversions' | 'revenue'>('leads');

  const sortedData = [...data].sort((a, b) => {
    if (sortBy === 'conversions') return b.converted - a.converted;
    if (sortBy === 'revenue') return b.revenue - a.revenue;
    return b.leads - a.leads;
  });

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Top Performing Gyms
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Ranked by customer inquiries, conversion rate and verified visit inflow
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Sort Selector */}
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-2.5 pr-7 py-1 text-[11px] font-bold text-slate-700 focus:outline-none focus:border-[#00A389] cursor-pointer hover:border-slate-300"
            >
              <option value="leads">Sort: Inflow Leads</option>
              <option value="conversions">Sort: Conversions</option>
              <option value="revenue">Sort: Revenue</option>
            </select>
            <ChevronDown className="h-3 w-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[580px]">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-2.5 px-2">Rank</th>
              <th className="py-2.5 px-3">Gym Facility</th>
              <th className="py-2.5 px-3">Provider</th>
              <th className="py-2.5 px-2 text-center">Views</th>
              <th className="py-2.5 px-2 text-center">Leads</th>
              <th className="py-2.5 px-2 text-center">Converted</th>
              <th className="py-2.5 px-2 text-center">Rate</th>
              <th className="py-2.5 px-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {sortedData.slice(0, 5).map((gym, idx) => (
              <tr key={gym.gymId || idx} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-2">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                      idx === 0
                        ? 'bg-amber-100 text-amber-800'
                        : idx === 1
                        ? 'bg-slate-200 text-slate-700'
                        : idx === 2
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {idx + 1}
                  </span>
                </td>
                <td className="py-3 px-3">
                  <div
                    onClick={() => navigate(`/gyms/${gym.gymId}`)}
                    className="font-bold text-slate-900 hover:text-[#00A389] cursor-pointer transition-colors"
                  >
                    {gym.gymName}
                  </div>
                  <div className="text-[10px] text-slate-400">{gym.location}</div>
                </td>
                <td className="py-3 px-3 text-slate-600 font-semibold">{gym.providerName}</td>
                <td className="py-3 px-2 text-center text-slate-500 font-mono text-[11px]">
                  {gym.views}
                </td>
                <td className="py-3 px-2 text-center font-bold text-slate-900 font-mono">
                  {gym.leads}
                </td>
                <td className="py-3 px-2 text-center font-bold text-emerald-600 font-mono">
                  {gym.converted}
                </td>
                <td className="py-3 px-2 text-center">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-teal-50 text-[#008f77] border border-teal-100">
                    {gym.conversionRate}%
                  </span>
                </td>
                <td className="py-3 px-2 text-right">
                  <button
                    onClick={() => navigate(`/gyms/${gym.gymId}`)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-700 hover:text-[#00A389] transition-colors cursor-pointer shadow-2xs"
                  >
                    Details
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer / View All */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-400 text-[11px]">Showing top 5 facilities</span>
        <button
          onClick={() => navigate('/gyms')}
          className="font-bold text-[#00A389] hover:underline flex items-center space-x-1 cursor-pointer"
        >
          <span>View All Gyms</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
