import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  Dumbbell,
  UserCheck,
  CreditCard,
  CheckCircle2,
  ArrowUpRight,
} from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, RecentActivityItem } from '../../types/analytics';

interface RecentActivityTimelineProps {
  activities: RecentActivityItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
}

export default function RecentActivityTimeline({
  activities,
  dateFilter,
  onDateFilterChange,
}: RecentActivityTimelineProps) {
  const navigate = useNavigate();

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'provider_registered':
        return <Building2 className="w-4 h-4 text-indigo-600" />;
      case 'gym_approved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'gym_added':
        return <Dumbbell className="w-4 h-4 text-teal-600" />;
      case 'lead_converted':
        return <CreditCard className="w-4 h-4 text-[#00A389]" />;
      case 'lead_received':
      default:
        return <UserCheck className="w-4 h-4 text-blue-600" />;
    }
  };

  const getActivityBg = (type: string) => {
    switch (type) {
      case 'provider_registered':
        return 'bg-indigo-50 border-indigo-100';
      case 'gym_approved':
        return 'bg-emerald-50 border-emerald-100';
      case 'gym_added':
        return 'bg-teal-50 border-teal-100';
      case 'lead_converted':
        return 'bg-emerald-50 border-emerald-100';
      case 'lead_received':
      default:
        return 'bg-blue-50 border-blue-100';
    }
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">
              Real-Time Platform Activity Stream
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              Live operational audit log: gym onboarding, verifications and customer lead conversions
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Timeline List */}
      <div className="relative pl-6 space-y-4 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-100">
        {activities.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 font-medium">
            No platform events recorded in the selected period.
          </div>
        ) : (
          activities.slice(0, 7).map((act, idx) => (
            <div
              key={act.id || idx}
              onClick={() => act.link && navigate(act.link)}
              className="relative flex items-start justify-between p-3 rounded-xl hover:bg-slate-50/80 transition-colors cursor-pointer group"
            >
              {/* Timeline Marker Dot */}
              <div
                className={`absolute -left-6 top-3.5 w-6 h-6 rounded-full border flex items-center justify-center bg-white shadow-xs ${getActivityBg(
                  act.type
                )}`}
              >
                {getActivityIcon(act.type)}
              </div>

              {/* Event Content */}
              <div className="pr-4">
                <div className="text-xs font-bold text-slate-900 group-hover:text-[#00A389] transition-colors flex items-center space-x-1.5">
                  <span>{act.title}</span>
                  <ArrowUpRight className="w-3 h-3 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                  {act.description}
                </p>
              </div>

              {/* Timestamp */}
              <div className="shrink-0 text-right">
                <span className="text-[10px] font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                  {act.date.split('T')[0]}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-medium">
        <span>Logged automatically from MongoDB database collections</span>
        <button
          onClick={() => navigate('/analysis')}
          className="font-bold text-[#00A389] hover:underline cursor-pointer"
        >
          Detailed Analysis & Logs →
        </button>
      </div>
    </div>
  );
}
