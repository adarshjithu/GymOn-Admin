import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, ArrowRight, ChevronDown } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, TopProviderItem } from '../../types/analytics';

interface TopProvidersTableProps {
  data: TopProviderItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function TopProvidersTable({
  data,
  dateFilter,
  onDateFilterChange,
}: TopProvidersTableProps) {
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState<'leads' | 'gyms' | 'revenue'>('leads');

  const sortedData = [...data].sort((a, b) => {
    if (sortBy === 'gyms') return b.totalGyms - a.totalGyms;
    if (sortBy === 'revenue') return b.revenue - a.revenue;
    return b.leads - a.leads;
  });

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Top Performing Providers
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Ranked by facility network size, verified leads and estimated booking revenue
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
              <option value="leads">Sort: Leads</option>
              <option value="gyms">Sort: Gyms</option>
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
              <th className="py-2.5 px-3">Provider Partner</th>
              <th className="py-2.5 px-2 text-center">Gyms</th>
              <th className="py-2.5 px-2 text-center">Leads</th>
              <th className="py-2.5 px-2 text-center">Converted</th>
              <th className="py-2.5 px-3 text-right">Revenue</th>
              <th className="py-2.5 px-2 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {sortedData.slice(0, 5).map((prov, idx) => (
              <tr key={prov.providerId || idx} className="hover:bg-slate-50/70 transition-colors">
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
                    onClick={() => navigate(`/providers/${prov.providerId}`)}
                    className="font-bold text-slate-900 hover:text-[#00A389] cursor-pointer transition-colors"
                  >
                    {prov.providerName}
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">{prov.providerId}</div>
                </td>
                <td className="py-3 px-2 text-center font-bold text-slate-800 font-mono">
                  {prov.totalGyms} ({prov.activeGyms} active)
                </td>
                <td className="py-3 px-2 text-center font-bold text-slate-900 font-mono">
                  {prov.leads}
                </td>
                <td className="py-3 px-2 text-center font-bold text-emerald-600 font-mono">
                  {prov.converted}
                </td>
                <td className="py-3 px-3 text-right font-black text-slate-900">
                  ₹{prov.revenue.toLocaleString('en-IN')}
                </td>
                <td className="py-3 px-2 text-center">
                  <span
                    className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      prov.status === 'Active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        prov.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    />
                    <span>{prov.status}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer / View All */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-400 text-[11px]">Showing top 5 partner networks</span>
        <button
          onClick={() => navigate('/providers')}
          className="font-bold text-[#00A389] hover:underline flex items-center space-x-1 cursor-pointer"
        >
          <span>View All Providers</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
