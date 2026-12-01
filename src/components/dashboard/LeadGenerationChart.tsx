import { useState } from 'react';
import { Users } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, LeadGenChartPoint } from '../../types/analytics';

interface LeadGenerationChartProps {
  data: LeadGenChartPoint[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  totalLeads: number;
  convertedLeads: number;
  growthPercentage: number;
}

export default function LeadGenerationChart({
  data,
  dateFilter,
  onDateFilterChange,
  totalLeads,
  convertedLeads,
  growthPercentage,
}: LeadGenerationChartProps) {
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
  const yHeadroom = Math.ceil(maxVal * 1.25);

  const validDays = Math.max(1, data.length);
  const avgDailyLeads = (totalLeads / validDays).toFixed(1);
  const peakPoint = data.reduce(
    (max, curr) => (curr.total > max.total ? curr : max),
    data[0] || { label: 'None', total: 0 }
  );

  const points = data.map((d, i) => {
    const x = padLeft + (i / Math.max(1, data.length - 1)) * chartW;
    const yTotal = padTop + chartH - (d.total / yHeadroom) * chartH;
    const yConverted = padTop + chartH - (d.converted / yHeadroom) * chartH;
    return { x, yTotal, yConverted, ...d };
  });

  const generateSmoothPath = (pts: Array<{ x: number; y: number }>) => {
    if (pts.length < 2) return '';
    return pts.reduce((path, pt, i) => {
      if (i === 0) return `M ${pt.x},${pt.y}`;
      const prev = pts[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `${path} C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
    }, '');
  };

  const totalPath = generateSmoothPath(points.map((p) => ({ x: p.x, y: p.yTotal })));
  const convertedPath = generateSmoothPath(points.map((p) => ({ x: p.x, y: p.yConverted })));

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Lead Generation Trend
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
              Daily customer inquiries vs converted fitness walk-ins
            </p>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Metrics Strip */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Avg Daily Leads
          </span>
          <span className="text-sm font-black text-slate-900">{avgDailyLeads}</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Converted Leads
          </span>
          <span className="text-sm font-black text-emerald-600">{convertedLeads}</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Peak Period
          </span>
          <span className="text-sm font-black text-slate-900 truncate block">
            {peakPoint.label} ({peakPoint.total})
          </span>
        </div>
      </div>

      {/* Line Chart */}
      <div className="relative pt-2">
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div
            className="absolute top-0 z-20 pointer-events-none -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold"
            style={{
              left: `${(points[hoveredIdx].x / svgWidth) * 100}%`,
            }}
          >
            <div className="text-slate-300 text-[10px]">{points[hoveredIdx].label}</div>
            <div className="text-blue-300">Total Leads: {points[hoveredIdx].total}</div>
            <div className="text-emerald-400">Converted: {points[hoveredIdx].converted}</div>
          </div>
        )}

        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-44 overflow-visible">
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

          {/* Total Line (Navy / Slate 900) */}
          <path d={totalPath} fill="none" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />

          {/* Converted Line (Emerald) */}
          <path d={convertedPath} fill="none" stroke="#00A389" strokeWidth="2.5" strokeLinecap="round" />

          {/* Points & Hitboxes */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.yTotal} r="3" fill="#0F172A" />
              <circle cx={pt.x} cy={pt.yConverted} r="3" fill="#00A389" />

              <rect
                x={pt.x - chartW / points.length / 2}
                y={padTop}
                width={chartW / points.length}
                height={chartH}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              />

              <text
                x={pt.x}
                y={padTop + chartH + 15}
                textAnchor="middle"
                fontSize="9"
                fontWeight={hoveredIdx === idx ? '800' : '600'}
                fill={hoveredIdx === idx ? '#0F172A' : '#94A3B8'}
              >
                {pt.label}
              </text>
            </g>
          ))}
        </svg>

        {/* Legend */}
        <div className="flex items-center justify-center space-x-6 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-1 rounded-full bg-[#0F172A]" />
            <span>Total Inquiries</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-1 rounded-full bg-[#00A389]" />
            <span>Converted Customers</span>
          </div>
        </div>
      </div>
    </div>
  );
}
