import type { ReactNode } from 'react';
import SectionDateFilter from './SectionDateFilter';
import KpiCard from './KpiCard';
import type { DateFilterValue, KpiCardData } from '../../types/analytics';

interface KpiOverviewSectionProps {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  cards: Array<{
    data: KpiCardData;
    icon: ReactNode;
  }>;
}

export default function KpiOverviewSection({
  title,
  subtitle,
  icon,
  dateFilter,
  onDateFilterChange,
  cards,
}: KpiOverviewSectionProps) {
  return (
    <div className="space-y-2.5">
      {/* Section Header with Independent Date Filter */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-1 rounded-lg bg-slate-100 text-slate-700">{icon}</div>
          <div>
            <h2 className="text-xs font-black text-slate-800 tracking-tight uppercase">
              {title}
            </h2>
            {subtitle && <p className="text-[10px] text-slate-400 font-medium">{subtitle}</p>}
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* 3 KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {cards.map((card, idx) => (
          <KpiCard key={idx} data={card.data} icon={card.icon} />
        ))}
      </div>
    </div>
  );
}
