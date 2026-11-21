import { useState } from 'react';
import { BarChart3, TrendingUp, Info } from 'lucide-react';

export interface ChartCategoryData {
  label: string;
  subLabel?: string;
  series1: number; // e.g. Total Leads / Requested Entries
  series2: number; // e.g. Converted Leads / Entries
  series3: number; // e.g. Active / Follow-up
}

interface LeadBarChartProps {
  title?: string;
  subtitle?: string;
  series1Name?: string;
  series2Name?: string;
  series3Name?: string;
  data: ChartCategoryData[];
  valueUnit?: string;
}

export default function LeadBarChart({
  title = 'Lead based chart---',
  subtitle = 'Comparison across performance segments and categories',
  series1Name = 'Total Leads',
  series2Name = 'Converted Leads',
  series3Name = 'Active / Follow-up',
  data,
  valueUnit = 'k',
}: LeadBarChartProps) {
  const [hoveredBar, setHoveredBar] = useState<{
    categoryIndex: number;
    seriesIndex: number;
    val: number;
    category: string;
    seriesName: string;
  } | null>(null);

  // Determine max value for Y-axis scale (default to 6 if max is <= 6, similar to wireframe)
  const rawMax = Math.max(
    ...data.flatMap((d) => [d.series1, d.series2, d.series3]),
    6
  );
  const yMax = Math.ceil(rawMax * 1.15); // Add headroom for top labels
  const yTicks = [0, Math.round(yMax * 0.33), Math.round(yMax * 0.66), yMax];

  // Colors matching wireframe: Series 1 = Navy/Slate (#0F172A), Series 2 = Teal (#00A389), Series 3 = Muted Slate (#94A3B8)
  const colors = [
    { fill: '#0F172A', hoverFill: '#1E293B', text: 'text-slate-900', bg: 'bg-slate-900' }, // Slate 900
    { fill: '#00A389', hoverFill: '#008F77', text: 'text-teal-700', bg: 'bg-teal-600' }, // GYMON Teal
    { fill: '#94A3B8', hoverFill: '#64748B', text: 'text-slate-500', bg: 'bg-slate-400' }, // Soft Slate
  ];

  // SVG dimensions
  const svgWidth = 720;
  const svgHeight = 320;
  const paddingLeft = 45;
  const paddingRight = 25;
  const paddingTop = 35;
  const paddingBottom = 45;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const groupWidth = chartWidth / data.length;
  const barWidth = Math.min(22, (groupWidth - 28) / 3);
  const barSpacing = 4;

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs transition-all hover:shadow-md">
      {/* Chart Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <span className="p-1.5 rounded-lg bg-teal-50 text-teal-700">
              <BarChart3 className="w-4 h-4" />
            </span>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">{title}</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-600 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-time</span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="relative mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto min-w-[500px] select-none"
        >
          {/* Grid lines & Y-axis labels */}
          {yTicks.map((tickVal, idx) => {
            const y = paddingTop + chartHeight - (tickVal / yMax) * chartHeight;
            return (
              <g key={`ytick-${idx}`}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray={idx === 0 ? 'none' : '3 3'}
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="11"
                  fontWeight="600"
                >
                  {tickVal}
                </text>
              </g>
            );
          })}

          {/* Grouped Bars */}
          {data.map((cat, catIdx) => {
            const groupCenterX = paddingLeft + catIdx * groupWidth + groupWidth / 2;
            const seriesValues = [cat.series1, cat.series2, cat.series3];
            const seriesNames = [series1Name, series2Name, series3Name];
            const totalGroupWidth = 3 * barWidth + 2 * barSpacing;
            const groupStartX = groupCenterX - totalGroupWidth / 2;

            return (
              <g key={`cat-${catIdx}`}>
                {/* 3 Bars for this Category */}
                {seriesValues.map((val, seriesIdx) => {
                  const barX = groupStartX + seriesIdx * (barWidth + barSpacing);
                  const barH = (val / yMax) * chartHeight;
                  const barY = paddingTop + chartHeight - barH;
                  const isHovered =
                    hoveredBar?.categoryIndex === catIdx &&
                    hoveredBar?.seriesIndex === seriesIdx;

                  return (
                    <g
                      key={`bar-${catIdx}-${seriesIdx}`}
                      className="cursor-pointer transition-all"
                      onMouseEnter={() =>
                        setHoveredBar({
                          categoryIndex: catIdx,
                          seriesIndex: seriesIdx,
                          val,
                          category: cat.label,
                          seriesName: seriesNames[seriesIdx],
                        })
                      }
                      onMouseLeave={() => setHoveredBar(null)}
                    >
                      {/* Bar Rectangle */}
                      <rect
                        x={barX}
                        y={barY}
                        width={barWidth}
                        height={Math.max(barH, 3)}
                        rx="3"
                        fill={isHovered ? colors[seriesIdx].hoverFill : colors[seriesIdx].fill}
                        opacity={hoveredBar && !isHovered ? 0.45 : 1}
                        className="transition-all duration-200"
                      />

                      {/* Number Label On Top Of Bar (as shown in wireframe: 4.3, 2.4, 2, etc.) */}
                      <text
                        x={barX + barWidth / 2}
                        y={barY - 6}
                        textAnchor="middle"
                        fill="#334155"
                        fontSize="10"
                        fontWeight="700"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {/* X-axis Category Label */}
                <text
                  x={groupCenterX}
                  y={paddingTop + chartHeight + 20}
                  textAnchor="middle"
                  fill="#1E293B"
                  fontSize="12"
                  fontWeight="700"
                >
                  {cat.label}
                </text>
                {cat.subLabel && (
                  <text
                    x={groupCenterX}
                    y={paddingTop + chartHeight + 34}
                    textAnchor="middle"
                    fill="#64748B"
                    fontSize="10"
                    fontWeight="500"
                  >
                    {cat.subLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Hover Tooltip Overlay */}
        {hoveredBar && (
          <div className="absolute top-2 right-4 bg-slate-900 text-white text-xs px-3 py-2 rounded-xl shadow-lg border border-slate-700 pointer-events-none animate-in fade-in zoom-in-95 duration-150">
            <div className="font-bold text-slate-200 flex items-center space-x-1 mb-0.5">
              <span>{hoveredBar.category}</span>
              <span className="text-slate-400">·</span>
              <span className="text-teal-400">{hoveredBar.seriesName}</span>
            </div>
            <div className="text-sm font-black text-white">
              {hoveredBar.val} {valueUnit}
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-700">
        <div className="flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#0F172A] inline-block shadow-2xs" />
          <span>{series1Name}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00A389] inline-block shadow-2xs" />
          <span>{series2Name}</span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8] inline-block shadow-2xs" />
          <span>{series3Name}</span>
        </div>
      </div>

      {/* Bottom Hint */}
      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 px-1">
        <div className="flex items-center space-x-1">
          <Info className="w-3 h-3 text-slate-400" />
          <span>Values represent standardized conversion volume per category.</span>
        </div>
        <span className="font-medium">Unit: {valueUnit}</span>
      </div>
    </div>
  );
}

