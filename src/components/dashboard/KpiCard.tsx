import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { KpiCardData } from '../../types/analytics';

interface KpiCardProps {
  data: KpiCardData;
  icon: ReactNode;
}

export default function KpiCard({ data, icon }: KpiCardProps) {
  const navigate = useNavigate();

  // Color theme styling
  const colorStyles = {
    purple: {
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      badgeBg: 'bg-indigo-50 text-indigo-700',
      sparkline: '#6366F1',
    },
    blue: {
      iconBg: 'bg-blue-50 text-blue-600 border-blue-100',
      badgeBg: 'bg-blue-50 text-blue-700',
      sparkline: '#3B82F6',
    },
    green: {
      iconBg: 'bg-teal-50 text-[#00A389] border-teal-100',
      badgeBg: 'bg-emerald-50 text-emerald-700',
      sparkline: '#00A389',
    },
    orange: {
      iconBg: 'bg-amber-50 text-amber-600 border-amber-100',
      badgeBg: 'bg-amber-50 text-amber-700',
      sparkline: '#F59E0B',
    },
    red: {
      iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
      badgeBg: 'bg-rose-50 text-rose-700',
      sparkline: '#EF4444',
    },
  }[data.colorScheme] || {
    iconBg: 'bg-slate-50 text-slate-700 border-slate-200',
    badgeBg: 'bg-slate-50 text-slate-700',
    sparkline: '#00A389',
  };

  // Sparkline SVG path generation
  const renderSparkline = (points: number[]) => {
    if (!points || points.length < 2) return null;
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const width = 64;
    const height = 22;

    const coords = points.map((val, idx) => {
      const x = (idx / (points.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 4) - 2;
      return `${x},${y}`;
    });

    const pathData = `M ${coords.join(' L ')}`;

    return (
      <svg width={width} height={height} className="overflow-visible shrink-0">
        <path
          d={pathData}
          fill="none"
          stroke={colorStyles.sparkline}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  };

  const isPositive = data.growth > 0;
  const isNeutral = data.growth === 0;

  return (
    <div
      onClick={() => data.redirectUrl && navigate(data.redirectUrl)}
      className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs hover:shadow-md hover:border-[#00A389]/40 transition-all cursor-pointer flex flex-col justify-between group"
      title={data.tooltip || `Click to view ${data.title}`}
    >
      {/* Top Row: Title & Themed Icon */}
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            {data.title}
          </span>
          {/* Numerical Value */}
          <div className="text-2xl font-black text-slate-900 tracking-tight mt-1 flex items-baseline space-x-1">
            <span>
              {data.isCurrency ? `₹${Number(data.numericValue).toLocaleString('en-IN')}` : data.value}
            </span>
          </div>
        </div>

        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${colorStyles.iconBg}`}
        >
          {icon}
        </div>
      </div>

      {/* Bottom Row: Growth Badge & Sparkline */}
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-slate-100">
        {/* Trend Indicator */}
        <div className="flex items-center space-x-1">
          {isPositive ? (
            <span className="inline-flex items-center space-x-0.5 text-[11px] font-bold text-emerald-600">
              <TrendingUp className="h-3 w-3" />
              <span>+{data.growth}%</span>
            </span>
          ) : isNeutral ? (
            <span className="inline-flex items-center space-x-0.5 text-[11px] font-semibold text-slate-400">
              <Minus className="h-3 w-3" />
              <span>0%</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-0.5 text-[11px] font-bold text-rose-600">
              <TrendingDown className="h-3 w-3" />
              <span>{data.growth}%</span>
            </span>
          )}
          <span className="text-[10px] text-slate-400 hidden sm:inline">vs prev</span>
        </div>

        {/* Sparkline */}
        <div>{renderSparkline(data.sparkline)}</div>
      </div>
    </div>
  );
}
