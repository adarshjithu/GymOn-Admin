import { useState } from 'react';
import { Dumbbell } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, GymRegChartPoint } from '../../types/analytics';

interface GymRegistrationChartProps {
  data: GymRegChartPoint[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  growthPercentage: number;
}

export default function GymRegistrationChart({
  data,
  dateFilter,
  onDateFilterChange,
  growthPercentage,
}: GymRegistrationChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgWidth = 500;
  const svgHeight = 220;
  const padLeft = 35;
  const padRight = 15;
  const padTop = 20;
  const padBottom = 30;

  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  const maxVal = Math.max(...data.map((d) => d.total), 5);
  const yHeadroom = Math.ceil(maxVal * 1.2);

  const barGroupWidth = chartW / Math.max(1, data.length);
  const barWidth = Math.min(24, barGroupWidth * 0.6);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
            <Dumbbell className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Gym Registrations Over Time
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  growthPercentage >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {growthPercentage >= 0 ? `+${growthPercentage}%` : `${growthPercentage}%`}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              New facility onboarding cadence & verification status
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* SVG Bar Chart */}
      <div className="relative pt-2">
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            className="absolute top-0 z-20 pointer-events-none -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold"
            style={{
              left: `${((padLeft + hoveredIdx * barGroupWidth + barGroupWidth / 2) / svgWidth) * 100}%`,
            }}
          >
            <div className="text-slate-300 text-[10px]">{data[hoveredIdx].label}</div>
            <div className="text-white">Total: {data[hoveredIdx].total}</div>
            <div className="text-emerald-400 text-[10px]">Active: {data[hoveredIdx].active}</div>
            <div className="text-amber-400 text-[10px]">Pending: {data[hoveredIdx].pending}</div>
          </div>
        )}

        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-48 overflow-visible">
          {/* Gridlines */}
          {[0, Math.round(yHeadroom / 2), yHeadroom].map((val, idx) => {
            const y = padTop + chartH - (val / yHeadroom) * chartH;
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#F1F5F9"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="600"
                  fill="#94A3B8"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Bars */}
          {data.map((d, idx) => {
            const groupX = padLeft + idx * barGroupWidth;
            const barX = groupX + (barGroupWidth - barWidth) / 2;
            const totalH = (d.total / yHeadroom) * chartH;
            const pendingH = (d.pending / yHeadroom) * chartH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Background Total Bar (Muted) */}
                <rect
                  x={barX}
                  y={padTop + chartH - totalH}
                  width={barWidth}
                  height={Math.max(2, totalH)}
                  rx="4"
                  fill={isHovered ? '#008f77' : '#00A389'}
                  className="transition-colors"
                />

                {/* Inner Pending Cap */}
                {pendingH > 0 && (
                  <rect
                    x={barX}
                    y={padTop + chartH - totalH}
                    width={barWidth}
                    height={Math.max(2, pendingH)}
                    rx="4"
                    fill="#F59E0B"
                  />
                )}

                {/* X-Axis Label */}
                <text
                  x={groupX + barGroupWidth / 2}
                  y={padTop + chartH + 15}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight={isHovered ? '800' : '600'}
                  fill={isHovered ? '#0F172A' : '#94A3B8'}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Legend */}
        <div className="flex items-center justify-center space-x-6 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#00A389]" />
            <span>Active Registrations</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]" />
            <span>Pending Review</span>
          </div>
        </div>
      </div>
    </div>
  );
}
