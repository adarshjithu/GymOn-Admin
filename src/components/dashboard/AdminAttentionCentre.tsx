import { useNavigate } from 'react-router-dom';
import { AlertCircle, Clock, Users, ShieldAlert, ArrowRight } from 'lucide-react';
import type { AdminAttentionData } from '../../types/analytics';

interface AdminAttentionCentreProps {
  data: AdminAttentionData;
}

export default function AdminAttentionCentre({ data }: AdminAttentionCentreProps) {
  const navigate = useNavigate();

  const totalActionCount =
    (data.pendingGymApprovals?.count || 0) +
    (data.unconvertedLeads?.count || 0) +
    (data.blockedProviders?.count || 0);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Admin Attention Centre
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Items requiring immediate review, action or follow-up
            </p>
          </div>
        </div>

        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${
            totalActionCount > 0
              ? 'bg-amber-50 text-amber-700 border-amber-200 animate-pulse'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {totalActionCount > 0 ? `${totalActionCount} Actions Pending` : 'All Clear'}
        </span>
      </div>

      {/* Actionable Category Cards */}
      <div className="space-y-2.5">
        {/* Item 1: Pending Gym Approvals */}
        <div
          onClick={() => navigate('/gyms?status=pending')}
          className="p-3 rounded-xl border border-amber-100 bg-amber-50/40 hover:bg-amber-50 hover:border-amber-200 transition-all cursor-pointer flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                Pending Facility Approvals
              </div>
              <div className="text-[10px] text-slate-500">
                {data.pendingGymApprovals?.count || 0} gym locations waiting for verification
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-amber-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        {/* Item 2: Unconverted Inquiries */}
        <div
          onClick={() => navigate('/leads?status=new')}
          className="p-3 rounded-xl border border-blue-100 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-200 transition-all cursor-pointer flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                Uncontacted Customer Leads
              </div>
              <div className="text-[10px] text-slate-500">
                {data.unconvertedLeads?.count || 0} customer visit requests needing follow-up
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-blue-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>

        {/* Item 3: Suspended / Blocked Providers */}
        <div
          onClick={() => navigate('/providers?status=Blocked')}
          className="p-3 rounded-xl border border-rose-100 bg-rose-50/40 hover:bg-rose-50 hover:border-rose-200 transition-all cursor-pointer flex items-center justify-between group"
        >
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-rose-700 transition-colors">
                Suspended Provider Accounts
              </div>
              <div className="text-[10px] text-slate-500">
                {data.blockedProviders?.count || 0} provider accounts flagged or inactive
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-rose-600 group-hover:translate-x-0.5 transition-transform shrink-0" />
        </div>
      </div>

      {/* Footer Info */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold text-slate-500">
        <span>GYMON Security & Operations</span>
        <button
          onClick={() => navigate('/gyms')}
          className="text-[#00A389] hover:underline cursor-pointer"
        >
          Open Gym Review Queue →
        </button>
      </div>
    </div>
  );
}
