import { useNavigate } from 'react-router-dom';
import { UserPlus, ArrowRight } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, RecentLeadEnquiry } from '../../types/analytics';

interface RecentLeadsTableProps {
  data: RecentLeadEnquiry[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function RecentLeadsTable({
  data,
  dateFilter,
  onDateFilterChange,
}: RecentLeadsTableProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
            <UserPlus className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Recent Lead Enquiries
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Latest walk-in visit inquiries and customer requests
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[500px]">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">Gym Facility</th>
              <th className="py-2.5 px-3">Provider</th>
              <th className="py-2.5 px-3">Enquiry Date</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {data.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                  No lead inquiries in the selected period.
                </td>
              </tr>
            ) : (
              data.slice(0, 5).map((lead, idx) => (
                <tr key={lead.id || idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-bold text-slate-900">{lead.customerName}</td>
                  <td className="py-3 px-3 text-slate-700">{lead.gymName}</td>
                  <td className="py-3 px-3 text-slate-500">{lead.providerName}</td>
                  <td className="py-3 px-3 text-slate-400 text-[11px] whitespace-nowrap">
                    {lead.enquiryDate.split('T')[0]}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        lead.status === 'Closed' || lead.status === 'CLOSED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : lead.status === 'Contacted' || lead.status === 'CONTACTED'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {lead.status}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-right">
                    <button
                      onClick={() => navigate('/leads')}
                      className="text-[#00A389] hover:underline font-bold text-[11px] cursor-pointer"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / View All */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-400 text-[11px]">Real-time customer inflow</span>
        <button
          onClick={() => navigate('/leads')}
          className="font-bold text-[#00A389] hover:underline flex items-center space-x-1 cursor-pointer"
        >
          <span>View All Leads</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
