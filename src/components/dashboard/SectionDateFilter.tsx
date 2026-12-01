import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, Check, X } from 'lucide-react';
import type { DateFilterValue, DateRangeKey } from '../../types/analytics';

interface SectionDateFilterProps {
  value: DateFilterValue;
  onChange: (newValue: DateFilterValue) => void;
  size?: 'sm' | 'md';
}

const RANGE_OPTIONS: Array<{ key: DateRangeKey; label: string }> = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: 'month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'year', label: 'This Year' },
  { key: 'last_year', label: 'Last Year' },
  { key: 'custom', label: 'Custom Date Range' },
];

export default function SectionDateFilter({
  value,
  onChange,
  size = 'sm',
}: SectionDateFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCustomOpen, setIsCustomOpen] = useState(false);
  const [customStart, setCustomStart] = useState(value.startDate || '');
  const [customEnd, setCustomEnd] = useState(value.endDate || '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsCustomOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLabel =
    value.range === 'custom' && value.startDate && value.endDate
      ? `${value.startDate.slice(5)} to ${value.endDate.slice(5)}`
      : RANGE_OPTIONS.find((opt) => opt.key === value.range)?.label || 'All Time';

  const handleSelectOption = (key: DateRangeKey) => {
    if (key === 'custom') {
      setIsCustomOpen(true);
      return;
    }
    onChange({ range: key });
    setIsOpen(false);
    setIsCustomOpen(false);
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStart || !customEnd) {
      setErrorMsg('Please select both from and to dates.');
      return;
    }
    if (new Date(customStart) > new Date(customEnd)) {
      setErrorMsg('From date cannot be after to date.');
      return;
    }
    setErrorMsg(null);
    onChange({
      range: 'custom',
      startDate: customStart,
      endDate: customEnd,
    });
    setIsOpen(false);
    setIsCustomOpen(false);
  };

  const handleClearCustom = () => {
    setCustomStart('');
    setCustomEnd('');
    setErrorMsg(null);
    onChange({ range: 'all' });
    setIsOpen(false);
    setIsCustomOpen(false);
  };

  return (
    <div className="relative inline-block text-left" ref={containerRef}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`inline-flex items-center space-x-1.5 rounded-xl border transition-all cursor-pointer shadow-2xs font-bold ${
          value.range !== 'all'
            ? 'bg-teal-50/80 border-teal-200 text-[#008f77] hover:bg-teal-100/70'
            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
        } ${size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'}`}
        title="Filter this section by date range"
      >
        <Calendar className={`shrink-0 ${size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} ${value.range !== 'all' ? 'text-[#00A389]' : 'text-slate-400'}`} />
        <span className="truncate max-w-[120px] sm:max-w-none">{currentLabel}</span>
        <ChevronDown className={`shrink-0 ${size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-52 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-1.5 z-30 animate-in fade-in zoom-in-95 duration-150">
          {!isCustomOpen ? (
            <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
              <div className="py-1">
                {RANGE_OPTIONS.map((opt) => {
                  const isSelected = value.range === opt.key;
                  return (
                    <button
                      key={opt.key}
                      onClick={() => handleSelectOption(opt.key)}
                      className={`w-full px-3.5 py-2 text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-teal-50 text-[#008f77]'
                          : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      <span>{opt.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#00A389]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Custom Date Range Sub-Form */
            <form onSubmit={handleApplyCustom} className="p-3.5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="text-xs font-black text-slate-800">Custom Date Range</span>
                <button
                  type="button"
                  onClick={() => setIsCustomOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {errorMsg && (
                <div className="p-2 bg-rose-50 border border-rose-200 rounded-lg text-[10px] text-rose-700 font-bold">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389]"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={handleClearCustom}
                  className="text-[11px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 rounded-lg bg-[#00A389] hover:bg-[#008f77] text-white text-[11px] font-bold shadow-2xs cursor-pointer"
                >
                  Apply Filter
                </button>
              </div>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
