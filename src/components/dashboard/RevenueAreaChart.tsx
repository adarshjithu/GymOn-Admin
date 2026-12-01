import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import SectionDateFilter from './SectionDateFilter';
import type { DateFilterValue, RevenueChartPoint } from '../../types/analytics';

interface RevenueAreaChartProps {
  data: RevenueChartPoint[];
  dateFilter: DateFilterValue;
  onDateFilterChange: (newFilter: DateFilterValue) => void;
  totalPeriodRevenue: number;
  growthPercentage: number;
}

export default function RevenueAreaChart({
  data,
  dateFilter,
  onDateFilterChange,
  totalPeriodRevenue,
  growthPercentage,
}: RevenueAreaChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // SVG dimensions
  const svgWidth = 600;
  const svgHeight = 220;
  const padLeft = 45;
  const padRight = 20;
  const padTop = 25;
  const padBottom = 30;

  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;

  // Compute maximum revenue
  const maxVal = Math.max(
    ...data.map((d) => Math.max(d.revenue, d.previousRevenue)),
    1000
  );
  const yHeadroom = maxVal * 1.15;

  // Metrics summary
  const validDays = Math.max(1, data.length);
  const avgDailyRevenue = Math.round(totalPeriodRevenue / validDays);
  const peakPoint = data.reduce(
    (max, curr) => (curr.revenue > max.revenue ? curr : max),
    data[0] || { label: 'None', revenue: 0 }
  );

  // Bezier curve generation
  const points = data.map((d, i) => {
    const x = padLeft + (i / Math.max(1, data.length - 1)) * chartW;
    const y = padTop + chartH - (d.revenue / yHeadroom) * chartH;
    return { x, y, ...d };
  });

  const prevPoints = data.map((d, i) => {
    const x = padLeft + (i / Math.max(1, data.length - 1)) * chartW;
    const y = padTop + chartH - (d.previousRevenue / yHeadroom) * chartH;
    return { x, y };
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

  const linePath = generateSmoothPath(points);
  const areaPath = points.length > 0
    ? `${linePath} L ${points[points.length - 1].x},${padTop + chartH} L ${points[0].x},${padTop + chartH} Z`
    : '';

  const prevLinePath = generateSmoothPath(prevPoints);

  const yTicks = [0, Math.round(maxVal * 0.5), Math.round(maxVal)];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Revenue Analytics
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                Actual verified revenue performance vs previous period comparison
              </p>
            </div>
          </div>
        </div>

        <SectionDateFilter value={dateFilter} onChange={onDateFilterChange} />
      </div>

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Period Revenue
          </span>
          <span className="text-base font-black text-slate-900 tracking-tight">
            ₹{totalPeriodRevenue.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Avg Daily Revenue
          </span>
          <span className="text-base font-black text-slate-900 tracking-tight">
            ₹{avgDailyRevenue.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Period Growth
          </span>
          <span
            className={`text-base font-black tracking-tight ${
              growthPercentage >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {growthPercentage >= 0 ? `+${growthPercentage}%` : `${growthPercentage}%`}
          </span>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Peak Period ({peakPoint.label})
          </span>
          <span className="text-base font-black text-[#00A389] tracking-tight">
            ₹{(peakPoint.revenue || 0).toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="relative pt-2">
        {/* Tooltip Popup */}
        {hoveredIdx !== null && points[hoveredIdx] && (
          <div
            className="absolute top-0 z-20 pointer-events-none -translate-x-1/2 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold transition-all"
            style={{
              left: `${(points[hoveredIdx].x / svgWidth) * 100}%`,
            }}
          >
            <div className="text-slate-300 text-[10px]">{points[hoveredIdx].label}</div>
            <div className="text-emerald-400 font-extrabold text-xs">
              ₹{points[hoveredIdx].revenue.toLocaleString('en-IN')}
            </div>
            <div className="text-slate-400 text-[9px]">
              Prev: ₹{points[hoveredIdx].previousRevenue.toLocaleString('en-IN')}
            </div>
          </div>
        )}

        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-56 overflow-visible">
          <defs>
            <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00A389" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#00A389" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Gridlines & Y-Axis Labels */}
          {yTicks.map((val, idx) => {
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
                  x={padLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fontSize="9"
                  fontWeight="600"
                  fill="#94A3B8"
                >
                  ₹{val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                </text>
              </g>
            );
          })}

          {/* Previous Period Line (Dashed Slate) */}
          <path
            d={prevLinePath}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />

          {/* Current Period Area */}
          <path d={areaPath} fill="url(#revenueGrad)" />

          {/* Current Period Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#00A389"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Data Points & Hover Targets */}
          {points.map((pt, idx) => (
            <g key={idx}>
              {/* Visible Circle */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 5 : 3}
                fill={hoveredIdx === idx ? '#00A389' : '#FFFFFF'}
                stroke="#00A389"
                strokeWidth="2"
                className="transition-all"
              />

              {/* Invisible Hover Hitbox */}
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

              {/* X-Axis Label */}
              <text
                x={pt.x}
                y={padTop + chartH + 16}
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
        <div className="flex items-center justify-center space-x-6 mt-2 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
          <div className="flex items-center space-x-1.5">
            <span className="w-3 h-1 bg-[#00A389] rounded-full" />
            <span>Current Period</span>
          </div>
          <div className="flex items-center space-x-1.5 text-slate-400">
            <span className="w-3 h-0.5 border-t border-dashed border-slate-400" />
            <span>Previous Period</span>
          </div>
        </div>
      </div>
    </div>
  );
}
