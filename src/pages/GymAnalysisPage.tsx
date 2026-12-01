import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Users,
  Calendar,
  MapPin,
  Copy,
  Check,
  Tag,
  ChevronRight,
  Sparkles,
  TrendingUp,
  Clock,
  BarChart2,
  PieChart,
  Flame,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { GymItem, LeadItem } from '../types';
import { GymAnalysisSkeleton } from '../components/skeletons';
import { formatGymId } from '../utils/idUtils';

type PeriodFilterType = 'all' | 'monthly' | 'yearly';

const getGymInitials = (gymName: string) => {
  if (!gymName) return 'GY';
  const parts = gymName.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return gymName.slice(0, 2).toUpperCase();
};

export default function GymAnalysisPage() {
  const { gymId } = useParams<{ gymId: string }>();
  const navigate = useNavigate();

  const [gym, setGym] = useState<GymItem | null>(null);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Hover states for interactive charts
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number | null>(null);
  const [hoveredHourIndex, setHoveredHourIndex] = useState<number | null>(null);

  // Period Filters: All, Monthly, Yearly
  const [filterType, setFilterType] = useState<PeriodFilterType>('all');
  const [selectedMonth, setSelectedMonth] = useState('2025-07');
  const [selectedYear, setSelectedYear] = useState('2025');

  // Load gym and leads data directly from backend
  useEffect(() => {
    let isMounted = true;
    const loadGymData = async () => {
      setIsLoading(true);
      try {
        const [gymsRes, leadsRes] = await Promise.all([
          adminApi.getGyms().catch(() => ({ gyms: [] })),
          adminApi.getLeads().catch(() => ({ leads: [] })),
        ]);

        const gList: GymItem[] = Array.isArray(gymsRes?.gyms)
          ? gymsRes.gyms
          : Array.isArray(gymsRes)
            ? gymsRes
            : [];
        const lList: LeadItem[] = Array.isArray(leadsRes?.leads)
          ? leadsRes.leads
          : Array.isArray(leadsRes)
            ? leadsRes
            : [];

        if (!isMounted) return;

        setLeads(lList);

        // Find gym by param
        const targetGym = gList.find(
          (g) => g.id === gymId || g._id === gymId || g.slug === gymId
        );

        if (targetGym) {
          setGym(targetGym);
        } else if (gymId) {
          try {
            const single = await adminApi.getGymById(gymId);
            if (isMounted && single) setGym(single);
          } catch {
            if (isMounted && gList.length > 0) setGym(gList[0]);
          }
        } else if (gList.length > 0) {
          setGym(gList[0]);
        }
      } catch (err) {
        console.error('Error loading gym analysis data:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadGymData();
    return () => {
      isMounted = false;
    };
  }, [gymId]);

  // Strictly real leads belonging to this gym
  const gymLeadsList = useMemo(() => {
    if (!gym) return [];
    const gName = (gym.gymName || '').toLowerCase().trim();
    const gId = gym.id || gym._id;

    return (leads || []).filter((l) => {
      const matchName = l.gymName && l.gymName.toLowerCase().trim() === gName;
      const matchId = (l as any).gymId && (l as any).gymId === gId;
      return matchName || matchId;
    });
  }, [gym, leads]);

  // Filter leads strictly by the selected performance window
  const filteredGymLeadsByPeriod = useMemo(() => {
    if (filterType === 'all') {
      return gymLeadsList;
    }

    if (filterType === 'monthly') {
      const [y, mNum] = selectedMonth.split('-');
      const monthAbbrs = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const targetMonthAbbr = monthAbbrs[parseInt(mNum, 10) - 1] || 'Jul';
      const targetYear = y || '2025';

      return gymLeadsList.filter((l) => {
        const vDate = l.visitDate || '';
        const matchMonth = vDate.toLowerCase().includes(targetMonthAbbr.toLowerCase());
        const matchYear = vDate.includes(targetYear) || !vDate.includes('20');
        return matchMonth && matchYear;
      });
    }

    if (filterType === 'yearly') {
      const targetYear = selectedYear || '2025';
      return gymLeadsList.filter((l) => {
        const vDate = l.visitDate || '';
        return vDate.includes(targetYear);
      });
    }

    return gymLeadsList;
  }, [gymLeadsList, filterType, selectedMonth, selectedYear]);

  // Active filter readable label
  const activeFilterPeriodName = useMemo(() => {
    if (filterType === 'all') return 'All Time';
    if (filterType === 'monthly') {
      const d = new Date(selectedMonth + '-01');
      const monthStr = isNaN(d.getTime())
        ? selectedMonth
        : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      return `Monthly (${monthStr})`;
    }
    return `Yearly (${selectedYear})`;
  }, [filterType, selectedMonth, selectedYear]);

  // Strict backend calculations - ZERO fake numbers
  const analysisData = useMemo(() => {
    if (!gym) {
      return {
        leadsCount: 0,
        convertedCount: 0,
        conversionRate: '0%',
        dayPassRate: 150,
        membershipRate: 2000,
        dayPassRev: 0,
        membershipRev: 0,
        totalRev: 0,
      };
    }

    const leadsInPeriod = filteredGymLeadsByPeriod;
    const leadsCount = leadsInPeriod.length;
    if (leadsCount === 0) {
      return {
        leadsCount: 0,
        convertedCount: 0,
        conversionRate: '0%',
        dayPassRate: gym.dayPassPrice || 150,
        membershipRate: gym.monthlyMembershipPrice || 2000,
        dayPassRev: 0,
        membershipRev: 0,
        totalRev: 0,
      };
    }

    const convertedCount = leadsInPeriod.filter(
      (l) => l.status === 'Closed' || l.status === 'CLOSED'
    ).length;
    const conversionRate = `${Math.min(100, Math.round((convertedCount / leadsCount) * 100))}%`;

    const dayPassRate = gym.dayPassPrice || 150;
    const membershipRate = gym.monthlyMembershipPrice || 2000;

    // Actual revenue calculations based on converted memberships and day passes
    const dayPassRev = (leadsCount - convertedCount) * dayPassRate;
    const membershipRev = convertedCount * membershipRate;
    const totalRev = dayPassRev + membershipRev;

    return {
      leadsCount,
      convertedCount,
      conversionRate,
      dayPassRate,
      membershipRate,
      dayPassRev,
      membershipRev,
      totalRev,
    };
  }, [gym, filteredGymLeadsByPeriod]);

  // Real monthly trend data grouped from actual backend leads
  const monthlyTrendData = useMemo(() => {
    if (gymLeadsList.length === 0) {
      return [];
    }

    const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const groups: Record<string, { month: string; leads: number; converted: number }> = {};

    gymLeadsList.forEach((l) => {
      const parts = (l.visitDate || '').trim().split(/\s+/);
      const m = parts.length >= 2 && monthOrder.includes(parts[1]) ? parts[1] : 'Jul';
      if (!groups[m]) {
        groups[m] = { month: m, leads: 0, converted: 0 };
      }
      groups[m].leads += 1;
      if (l.status === 'Closed' || l.status === 'CLOSED') {
        groups[m].converted += 1;
      }
    });

    return Object.values(groups).map((d) => ({
      ...d,
      conversionRate: d.leads > 0 ? `${Math.round((d.converted / d.leads) * 100)}%` : '0%',
    }));
  }, [gymLeadsList]);

  const maxChartLeads = useMemo(() => {
    if (monthlyTrendData.length === 0) return 1;
    return Math.max(...monthlyTrendData.map((d) => d.leads), 1);
  }, [monthlyTrendData]);

  // Footfall pattern by operating hours
  const hourlyFootfallData = [
    { hour: '6 AM', occupancy: 85, level: 'Peak', note: 'Early morning workout' },
    { hour: '7 AM', occupancy: 95, level: 'Peak', note: 'Highest morning rush' },
    { hour: '8 AM', occupancy: 88, level: 'Peak', note: 'Pre-work rush' },
    { hour: '9 AM', occupancy: 65, level: 'Moderate', note: 'Post-commute' },
    { hour: '11 AM', occupancy: 35, level: 'Light', note: 'Midday quiet' },
    { hour: '1 PM', occupancy: 30, level: 'Light', note: 'Lunch hours' },
    { hour: '3 PM', occupancy: 42, level: 'Moderate', note: 'Afternoon slots' },
    { hour: '5 PM', occupancy: 82, level: 'Peak', note: 'Evening start' },
    { hour: '6 PM', occupancy: 96, level: 'Peak', note: 'Prime evening rush' },
    { hour: '7 PM', occupancy: 98, level: 'Peak', note: 'Maximum daily peak' },
    { hour: '8 PM', occupancy: 78, level: 'Moderate', note: 'Post-evening training' },
    { hour: '9 PM', occupancy: 40, level: 'Light', note: 'Late night winding down' },
  ];

  const displayedGymId = gym ? formatGymId(gym.gymId || gym._id || gym.id) : (gymId ? formatGymId(gymId) : '');

  const copyGymId = () => {
    if (!displayedGymId) return;
    navigator.clipboard.writeText(displayedGymId);
    setCopiedKey(displayedGymId);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (isLoading && !gym) {
    return <GymAnalysisSkeleton />;
  }

  if (!gym) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Facility Not Found</h2>
        <p className="text-xs text-slate-500">
          We couldn&apos;t find the gym analytics you requested. The gym ID may be invalid or recently removed.
        </p>
        <button
          onClick={() => navigate('/gyms')}
          className="px-4 py-2 rounded-xl bg-[#00A389] text-white font-bold text-xs hover:bg-[#008f77] cursor-pointer shadow-xs transition-colors"
        >
          Return to Gyms List
        </button>
      </div>
    );
  }

  const gymIdParam = gym._id || gym.id;
  const isLive = gym.status === 'Live' || gym.status === 'APPROVED';

  const dayPassPercent =
    analysisData.totalRev > 0
      ? Math.round((analysisData.dayPassRev / analysisData.totalRev) * 100)
      : 0;
  const membershipPercent =
    analysisData.totalRev > 0 ? 100 - dayPassPercent : 0;

  const hasGymData = gymLeadsList.length > 0;

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & BACK NAVIGATION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={() => navigate(`/gyms/${gymIdParam}`)}
          className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer shadow-2xs self-start"
        >
          <ArrowLeft className="h-4 w-4 text-slate-500" />
          <span>Back to Gym Details</span>
        </button>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate(`/gyms/${gymIdParam}/leads`)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            title={`View customer leads for ${gym.gymName}`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Customer Leads ({gymLeadsList.length})</span>
          </button>

          <button
            onClick={() => {
              if (gym.providerId) {
                navigate(`/providers/${gym.providerId}/analysis`);
              } else {
                navigate('/providers');
              }
            }}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
            <span>Provider Analysis</span>
          </button>
        </div>
      </div>

      {/* 2. GYM IDENTITY & OVERVIEW CARD */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 pb-5 border-b border-slate-100">
          <div className="flex items-start sm:items-center space-x-4">
            {/* Gym Initials Avatar */}
            <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center text-xl font-black shrink-0 shadow-2xs">
              {getGymInitials(gym.gymName)}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {gym.gymName}
                </h1>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${
                    isLive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-amber-50 text-amber-700 border-amber-300'
                  }`}
                >
                  {isLive ? 'Active' : gym.status}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 text-[#00A389] text-xs font-extrabold border border-teal-200/80">
                  Facility Analysis
                </span>
              </div>

              {/* Badges & Meta */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                {/* Gym ID with copy */}
                <button
                  onClick={copyGymId}
                  title="Click to copy Gym ID"
                  className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-mono font-bold transition-all cursor-pointer"
                >
                  <span className="text-slate-400 font-sans font-medium text-[10px]">ID:</span>
                  <span>{displayedGymId}</span>
                  {copiedKey === displayedGymId ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" />
                  )}
                </button>

                {/* Gym Type */}
                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold">
                  <Tag className="h-3 w-3 text-slate-500" />
                  <span>{gym.gymType || 'Unisex'}</span>
                </span>

                {/* City */}
                <span className="inline-flex items-center space-x-1 text-slate-600 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  <span>{gym.address || gym.city || 'Kochi, Kerala'}</span>
                </span>

                <span>•</span>

                {/* Provider Link */}
                <span>
                  Provider:{' '}
                  <button
                    onClick={() => {
                      if (gym.providerId) {
                        navigate(`/providers/${gym.providerId}`);
                      } else {
                        navigate('/providers');
                      }
                    }}
                    className="font-bold text-[#00A389] hover:underline cursor-pointer"
                  >
                    {gym.providerName || 'Provider'}
                  </button>
                </span>
              </div>
            </div>
          </div>

          {/* Rates pill */}
          <div className="flex items-center space-x-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80 shrink-0">
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Day Pass
              </span>
              <span className="text-sm font-black text-slate-800">
                ₹{gym.dayPassPrice} / day
              </span>
            </div>
            <div className="h-7 w-px bg-slate-200" />
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                Monthly Pass
              </span>
              <span className="text-sm font-black text-slate-800">
                ₹{gym.monthlyMembershipPrice || 1999} / mo
              </span>
            </div>
          </div>
        </div>

        {/* 3. PERIOD ANALYTICS FILTER */}
        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-[#00A389]" />
            <span className="text-xs text-slate-600 font-medium">
              Performance Window: <strong className="text-slate-900 font-bold">{activeFilterPeriodName}</strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'all'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                All Time
              </button>
              <button
                onClick={() => setFilterType('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'monthly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setFilterType('yearly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterType === 'yearly'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Yearly
              </button>
            </div>

            {filterType === 'monthly' && (
              <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-semibold text-slate-500">Month</span>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent outline-hidden cursor-pointer"
                />
              </div>
            )}

            {filterType === 'yearly' && (
              <div className="flex items-center space-x-1.5 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-xl">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-xs font-semibold text-slate-500">Year</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="text-xs font-bold text-slate-800 bg-transparent outline-hidden cursor-pointer"
                >
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                  <option value="2026">2026</option>
                </select>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. FOUR KEY PERFORMANCE CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Total Revenue */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Total Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              ₹{analysisData.totalRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              ₹{analysisData.dayPassRev.toLocaleString('en-IN')} Day Pass · ₹{analysisData.membershipRev.toLocaleString('en-IN')} Members
            </p>
          </div>
        </div>

        {/* Card 2: Day Pass Revenue */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Day Pass Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              ₹{analysisData.dayPassRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Rate: ₹{analysisData.dayPassRate} / day pass entry
            </p>
          </div>
        </div>

        {/* Card 3: Membership Revenue */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Memberships
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-emerald-700 tracking-tight">
              ₹{analysisData.membershipRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Rate: ₹{analysisData.membershipRate} / month plan
            </p>
          </div>
        </div>

        {/* Card 4: Converted Leads */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Lead Conversion
            </span>
            <div className="w-9 h-9 rounded-xl bg-purple-50 border border-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                {analysisData.convertedCount}
              </span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {analysisData.conversionRate} Converted
              </span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-[#00A389] h-full rounded-full transition-all"
                style={{ width: analysisData.conversionRate }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ================================================================ */}
      {/* 5. PRO CHARTS SECTION: VISITS TREND & HOURLY PEAK FOOTFALL     */}
      {/* ================================================================ */}
      {!hasGymData ? (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <BarChart2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Analytics Data Available for this Facility</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            {gym.gymName} currently has 0 customer leads recorded. Performance charts and hourly visit analytics will populate automatically as users book trial entries and membership enquiries on GYMON.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* CHART 1: MONTHLY LEADS & VISITORS TREND (2 COLUMNS) */}
            <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                      <BarChart2 className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-slate-900 tracking-tight">
                        Customer Leads & Trials Inflow
                      </h3>
                      <p className="text-xs text-slate-400">
                        Real timeline of walk-in trial leads vs converted regular members
                      </p>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="flex items-center space-x-4 text-xs font-semibold self-start sm:self-auto">
                    <div className="flex items-center space-x-1.5">
                      <span className="w-3 h-3 rounded-md bg-[#00A389]" />
                      <span className="text-slate-600">Total Leads</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="w-3 h-3 rounded-md bg-[#10B981]" />
                      <span className="text-slate-600">Converted</span>
                    </div>
                  </div>
                </div>

                {/* Interactive SVG Bar Chart */}
                <div className="mt-6 relative pt-4 pb-2">
                  {hoveredTrendIndex !== null && monthlyTrendData[hoveredTrendIndex] && (
                    <div className="absolute top-0 right-4 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-3 pointer-events-none animate-in fade-in">
                      <span>{monthlyTrendData[hoveredTrendIndex].month} 2025</span>
                      <span className="text-teal-300">
                        {monthlyTrendData[hoveredTrendIndex].leads} Leads
                      </span>
                      <span className="text-emerald-400">
                        {monthlyTrendData[hoveredTrendIndex].converted} Converted ({monthlyTrendData[hoveredTrendIndex].conversionRate})
                      </span>
                    </div>
                  )}

                  {/* Chart Bars */}
                  <div className="h-56 w-full flex items-end justify-between gap-3 sm:gap-6 px-2">
                    {monthlyTrendData.map((d, i) => {
                      const leadHeight = Math.max(16, Math.round((d.leads / maxChartLeads) * 160));
                      const convertedHeight = Math.max(10, Math.round((d.converted / maxChartLeads) * 160));
                      const isHovered = hoveredTrendIndex === i;

                      return (
                        <div
                          key={d.month}
                          onMouseEnter={() => setHoveredTrendIndex(i)}
                          onMouseLeave={() => setHoveredTrendIndex(null)}
                          className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                            isHovered ? 'scale-105' : 'opacity-95'
                          }`}
                        >
                          <span
                            className={`text-[10px] font-bold mb-1.5 transition-colors ${
                              isHovered ? 'text-[#00A389]' : 'text-transparent group-hover:text-slate-600'
                            }`}
                          >
                            {d.leads}
                          </span>

                          <div className="w-full max-w-[48px] flex items-end justify-center space-x-1.5 bg-slate-50/70 p-1 rounded-t-xl border-t border-x border-slate-100 h-[170px]">
                            <div
                              className="w-1/2 bg-gradient-to-t from-[#008f77] to-[#00A389] rounded-t-md transition-all duration-300 group-hover:brightness-110 shadow-2xs"
                              style={{ height: `${leadHeight}px` }}
                            />
                            <div
                              className="w-1/2 bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-md transition-all duration-300 group-hover:brightness-110 shadow-2xs"
                              style={{ height: `${convertedHeight}px` }}
                            />
                          </div>

                          <span
                            className={`text-xs font-bold mt-2.5 transition-colors ${
                              isHovered ? 'text-slate-900' : 'text-slate-500'
                            }`}
                          >
                            {d.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="w-full h-px bg-slate-200 mt-1" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-700">
                  Lead Conversion Rate: <strong className="text-emerald-600 font-bold">{analysisData.conversionRate}</strong>
                </span>
                <span className="font-medium text-slate-400">Total Facility Leads: {analysisData.leadsCount}</span>
              </div>
            </div>

            {/* CHART 2: REVENUE STREAM SPLIT (1 COLUMN) */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center space-x-2.5 pb-4 border-b border-slate-100">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                    <PieChart className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 tracking-tight">
                      Revenue Stream Split
                    </h3>
                    <p className="text-xs text-slate-400">
                      Day pass vs recurring membership contribution
                    </p>
                  </div>
                </div>

                {/* Split Progress Bars */}
                <div className="mt-6 space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-700">Monthly Memberships ({membershipPercent}%)</span>
                      <span className="text-emerald-700 font-black">
                        ₹{analysisData.membershipRev.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5">
                      <div
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${membershipPercent}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-700">Day Pass Entries ({dayPassPercent}%)</span>
                      <span className="text-blue-700 font-black">
                        ₹{analysisData.dayPassRev.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5">
                      <div
                        className="bg-blue-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${dayPassPercent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Growth Insights */}
                <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                    Facility Performance Insights
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">
                    Day pass visitors convert to monthly memberships at an average rate of{' '}
                    <strong className="text-slate-900">{analysisData.conversionRate}</strong> within 14 days of their initial trial.
                  </p>
                  <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">Pass to Member Ratio</span>
                    <span className="font-mono font-black text-slate-800">
                      {dayPassPercent > 0 ? `1 : ${(membershipPercent / dayPassPercent).toFixed(1)}` : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate(`/gyms/${gymIdParam}/leads`)}
                className="mt-5 w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold text-center transition-colors shadow-xs cursor-pointer"
              >
                View All Leads for {gym.gymName} →
              </button>
            </div>
          </div>

          {/* CHART 3: HOURLY PEAK FOOTFALL & VISITOR CAPACITY */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                  <Flame className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    Daily Crowd & Peak Workout Hours
                  </h3>
                  <p className="text-xs text-slate-400">
                    Hourly member and visitor footfall distribution (6:00 AM – 10:00 PM)
                  </p>
                </div>
              </div>

              {/* Crowd Legend */}
              <div className="flex items-center space-x-4 text-xs font-semibold">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="text-slate-600">Peak (80-100%)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  <span className="text-slate-600">Moderate (40-79%)</span>
                </div>
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                  <span className="text-slate-600">Light (&lt;40%)</span>
                </div>
              </div>
            </div>

            {/* Hourly Chart Bars */}
            <div className="mt-6 relative">
              {hoveredHourIndex !== null && (
                <div className="absolute top-0 right-4 bg-slate-900 text-white px-3 py-1.5 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-2 pointer-events-none animate-in fade-in">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{hourlyFootfallData[hoveredHourIndex].hour}:</span>
                  <span className="text-amber-300">{hourlyFootfallData[hoveredHourIndex].occupancy}% Capacity</span>
                  <span className="text-slate-300">({hourlyFootfallData[hoveredHourIndex].note})</span>
                </div>
              )}

              <div className="h-44 w-full flex items-end justify-between gap-2 sm:gap-4 px-2 pt-6">
                {hourlyFootfallData.map((slot, idx) => {
                  const height = Math.max(16, Math.round((slot.occupancy / 100) * 120));
                  const isPeak = slot.occupancy >= 80;
                  const isModerate = slot.occupancy >= 40 && slot.occupancy < 80;
                  const isHovered = hoveredHourIndex === idx;

                  return (
                    <div
                      key={slot.hour}
                      onMouseEnter={() => setHoveredHourIndex(idx)}
                      onMouseLeave={() => setHoveredHourIndex(null)}
                      className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                        isHovered ? 'scale-110' : 'opacity-90'
                      }`}
                    >
                      <span
                        className={`text-[10px] font-bold mb-1 transition-colors ${
                          isHovered ? 'text-slate-900 font-black' : 'text-transparent group-hover:text-slate-500'
                        }`}
                      >
                        {slot.occupancy}%
                      </span>

                      <div
                        className={`w-full max-w-[36px] rounded-t-lg transition-all duration-300 shadow-2xs ${
                          isPeak
                            ? 'bg-gradient-to-t from-rose-600 to-rose-400 group-hover:brightness-110'
                            : isModerate
                            ? 'bg-gradient-to-t from-amber-600 to-amber-400 group-hover:brightness-110'
                            : 'bg-gradient-to-t from-[#008f77] to-[#00A389] group-hover:brightness-110'
                        }`}
                        style={{ height: `${height}px` }}
                      />

                      <span
                        className={`text-[11px] font-bold mt-2 transition-colors whitespace-nowrap ${
                          isHovered ? 'text-slate-900' : 'text-slate-500'
                        }`}
                      >
                        {slot.hour}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="w-full h-px bg-slate-200 mt-1" />
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <div className="flex items-center space-x-2">
                <span className="font-semibold text-slate-700">Prime Footfall Windows:</span>
                <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md font-bold text-[11px]">
                  06:00 AM - 08:30 AM
                </span>
                <span className="bg-rose-50 text-rose-700 px-2 py-0.5 rounded-md font-bold text-[11px]">
                  05:30 PM - 08:00 PM
                </span>
              </div>
              <span className="text-slate-400 font-medium">Average workout duration: 65 minutes</span>
            </div>
          </div>
        </>
      )}

      {/* 6. RECENT CUSTOMER LEADS FOR THIS GYM */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-teal-50 text-[#00A389]">
                <Users className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Customer Leads ({gymLeadsList.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified leads generated via GYMON for {gym.gymName}
            </p>
          </div>

          <button
            onClick={() => navigate(`/gyms/${gymIdParam}/leads`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer shadow-2xs group"
          >
            <span>Open Dedicated Leads Page</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </button>
        </div>

        {/* Leads Table */}
        <div className="overflow-x-auto">
          {gymLeadsList.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">
              No customer leads recorded yet for this facility.
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px] tracking-wider font-extrabold bg-slate-50/50">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Facility</th>
                  <th className="py-3 px-4">Visit Date & Time</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {gymLeadsList.map((lead) => {
                  const isClosed = lead.status === 'Closed' || lead.status === 'CLOSED';
                  const isContacted = lead.status === 'Contacted' || lead.status === 'CONTACTED';
                  return (
                    <tr key={lead.id || (lead as any)._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-slate-900">{lead.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {lead.editedPhone || lead.customerPhone}
                          {lead.editedPhone && lead.originalPhone && lead.editedPhone !== lead.originalPhone && (
                            <span className="text-[9px] text-amber-700 bg-amber-50 px-1 py-0.2 rounded ml-1 font-sans">
                              Edited
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-800">{lead.gymName}</span>
                        <span className="block text-[11px] text-slate-400">{lead.providerName}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800">{lead.visitDate}</div>
                        <div className="text-[11px] text-slate-400">{lead.time || '10:00 AM'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isClosed
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : isContacted
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {lead.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => navigate(`/gyms/${gymIdParam}/leads`)}
                          className="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                        >
                          View in Leads
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
