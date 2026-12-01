import { useNavigate } from 'react-router-dom';
import { CreditCard, ArrowRight } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, RecentTransactionItem } from '../../types/analytics';

interface RecentTransactionsTableProps {
  data: RecentTransactionItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function RecentTransactionsTable({
  data,
  dateFilter,
  onDateFilterChange,
}: RecentTransactionsTableProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Recent Transactions
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Verified customer payments, day pass tickets & recurring memberships
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[520px]">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              <th className="py-2.5 px-3">Transaction ID</th>
              <th className="py-2.5 px-3">Provider / Gym</th>
              <th className="py-2.5 px-3">Type</th>
              <th className="py-2.5 px-3 text-right">Amount</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="py-2.5 px-3 text-right">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {data.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                  No successful transactions in the selected period.
                </td>
              </tr>
            ) : (
              data.slice(0, 5).map((txn, idx) => (
                <tr key={txn.id || idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-slate-800 text-[11px]">
                    {txn.id}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-bold text-slate-900 truncate max-w-[140px]">
                      {txn.gymName}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate max-w-[140px]">
                      {txn.providerName}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-slate-600 text-[11px] whitespace-nowrap">
                    {txn.paymentType}
                  </td>
                  <td className="py-3 px-3 text-right font-black text-slate-900">
                    ₹{txn.amount.toLocaleString('en-IN')}
                  </td>
                  <td className="py-3 px-3 text-center">
                    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{txn.status}</span>
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-slate-400 text-[11px] whitespace-nowrap">
                    {txn.date.split('T')[0]}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Footer / View All */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
        <span className="text-slate-400 text-[11px]">Direct revenue settlements</span>
        <button
          onClick={() => navigate('/analysis')}
          className="font-bold text-[#00A389] hover:underline flex items-center space-x-1 cursor-pointer"
        >
          <span>View All Transactions</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
