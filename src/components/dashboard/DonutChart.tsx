import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, StatusDistributionItem } from '../../types/analytics';

interface DonutChartProps {
  title: string;
  subtitle: string;
  icon: ReactNode;
  data: StatusDistributionItem[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  centerLabel?: string;
}

export default function DonutChart({
  title,
  subtitle,
  icon,
  data,
  dateFilter,
  onDateFilterChange,
  centerLabel = 'Total',
}: DonutChartProps) {
  const navigate = useNavigate();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totalValue = data.reduce((sum, item) => sum + item.value, 0);

  // SVG dimensions
  const size = 180;
  const strokeWidth = 24;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  // Compute strokeDashoffset and strokeDasharray for each segment
  let accumulatedAngle = 0;
  const segments = data.map((item) => {
    const fraction = totalValue > 0 ? item.value / totalValue : 0;
    const dashLength = fraction * circumference;
    const dashSpace = circumference - dashLength;
    const rotation = accumulatedAngle * 360 - 90;
    accumulatedAngle += fraction;

    return {
      ...item,
      dashLength,
      dashSpace,
      rotation,
    };
  });

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
            {icon}
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 tracking-tight">{title}</h3>
            <p className="text-[11px] text-slate-400 font-medium">{subtitle}</p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Main Body: Donut and Side Legends */}
      <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
        {/* Donut Graphic */}
        <div className="relative shrink-0 flex items-center justify-center" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="overflow-visible">
            {/* Background ring */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="#F1F5F9"
              strokeWidth={strokeWidth}
            />

            {/* Colored Segments */}
            {segments.map((seg, idx) => {
              const isHovered = hoveredIdx === idx;
              return (
                <circle
                  key={idx}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                  strokeDasharray={`${seg.dashLength} ${seg.dashSpace}`}
                  strokeLinecap="round"
                  transform={`rotate(${seg.rotation} ${size / 2} ${size / 2})`}
                  className="transition-all cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => seg.redirectUrl && navigate(seg.redirectUrl)}
                />
              );
            })}
          </svg>

          {/* Center Text Indicator */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {hoveredIdx !== null ? data[hoveredIdx].name : centerLabel}
            </span>
            <span className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
              {hoveredIdx !== null ? data[hoveredIdx].value : totalValue}
            </span>
            {hoveredIdx !== null && (
              <span className="text-[11px] font-bold text-slate-500">
                {data[hoveredIdx].percentage}%
              </span>
            )}
          </div>
        </div>

        {/* Legend List */}
        <div className="flex-1 space-y-2 w-full max-w-xs">
          {data.map((item, idx) => {
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => item.redirectUrl && navigate(item.redirectUrl)}
                className={`flex items-center justify-between p-2 rounded-xl transition-all cursor-pointer ${
                  isHovered ? 'bg-slate-50 shadow-2xs' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center space-x-2.5 truncate">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-xs font-bold text-slate-700 truncate">
                    {item.name}
                  </span>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-xs font-black text-slate-900">{item.value}</span>
                  <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded-md">
                    {item.percentage}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer prompt */}
      <div className="text-[10px] text-slate-400 text-center pt-2 border-t border-slate-100">
        Click any segment to view filtered details in dedicated module
      </div>
    </div>
  );
}
