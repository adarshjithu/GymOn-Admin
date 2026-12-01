import { useState } from 'react';
import { Building2 } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, ProviderRegChartPoint } from '../../types/analytics';

interface ProviderRegistrationChartProps {
  data: ProviderRegChartPoint[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  growthPercentage: number;
}

export default function ProviderRegistrationChart({
  data,
  dateFilter,
  onDateFilterChange,
  growthPercentage,
}: ProviderRegistrationChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const svgWidth = 500;
  const svgHeight = 220;
  const padLeft = 35;
  const padRight = 15;
  const padTop = 20;
  const padBottom = 30;

  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  const maxVal = Math.max(...data.flatMap((d) => [d.new, d.active, d.inactive]), 5);
  const yHeadroom = Math.ceil(maxVal * 1.25);

  const groupWidth = chartW / Math.max(1, data.length);
  const singleBarW = Math.min(10, (groupWidth - 12) / 3);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-3">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center">
            <Building2 className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Provider Growth Analytics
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
              New business registrations vs active/inactive provider split
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Grouped Bar Chart */}
      <div className="relative pt-2">
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div
            className="absolute top-0 z-20 pointer-events-none -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold"
            style={{
              left: `${((padLeft + hoveredIdx * groupWidth + groupWidth / 2) / svgWidth) * 100}%`,
            }}
          >
            <div className="text-slate-300 text-[10px]">{data[hoveredIdx].label}</div>
            <div className="text-indigo-300">New Joined: {data[hoveredIdx].new}</div>
            <div className="text-emerald-400">Active Partners: {data[hoveredIdx].active}</div>
            <div className="text-rose-400">Blocked / Inactive: {data[hoveredIdx].inactive}</div>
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

          {/* Grouped Bars */}
          {data.map((d, idx) => {
            const groupX = padLeft + idx * groupWidth;
            const bar1X = groupX + groupWidth / 2 - singleBarW * 1.5 - 2;
            const bar2X = groupX + groupWidth / 2 - singleBarW / 2;
            const bar3X = groupX + groupWidth / 2 + singleBarW / 2 + 2;

            const hNew = (d.new / yHeadroom) * chartH;
            const hActive = (d.active / yHeadroom) * chartH;
            const hInactive = (d.inactive / yHeadroom) * chartH;
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Bar 1: New (Indigo) */}
                <rect
                  x={bar1X}
                  y={padTop + chartH - hNew}
                  width={singleBarW}
                  height={Math.max(2, hNew)}
                  rx="3"
                  fill={isHovered ? '#4338CA' : '#6366F1'}
                />

                {/* Bar 2: Active (Teal) */}
                <rect
                  x={bar2X}
                  y={padTop + chartH - hActive}
                  width={singleBarW}
                  height={Math.max(2, hActive)}
                  rx="3"
                  fill={isHovered ? '#008f77' : '#00A389'}
                />

                {/* Bar 3: Inactive (Rose) */}
                <rect
                  x={bar3X}
                  y={padTop + chartH - hInactive}
                  width={singleBarW}
                  height={Math.max(2, hInactive)}
                  rx="3"
                  fill={isHovered ? '#BE123C' : '#F43F5E'}
                />

                {/* X-Axis Label */}
                <text
                  x={groupX + groupWidth / 2}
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
        <div className="flex items-center justify-center space-x-5 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#6366F1]" />
            <span>New Joined</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#00A389]" />
            <span>Active Partners</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F43F5E]" />
            <span>Blocked / Suspended</span>
          </div>
        </div>
      </div>
    </div>
  );
}
