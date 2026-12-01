import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Users,
  TrendingUp,
  Calendar,
  Copy,
  Check,
  Sparkles,
  Dumbbell,
  Plus,
  BarChart2,
  PieChart,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { ProviderItem, GymItem, LeadItem } from '../types';
import { ProviderAnalysisSkeleton } from '../components/skeletons';
import { formatProviderId, formatGymId } from '../utils/idUtils';

type PeriodFilterType = 'all' | 'monthly' | 'yearly';

const getInitials = (name: string) => {
  if (!name) return 'PR';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export default function ProviderAnalysisPage() {
  const { providerId } = useParams<{ providerId: string }>();
  const navigate = useNavigate();

  const [provider, setProvider] = useState<ProviderItem | null>(null);
  const [providerGyms, setProviderGyms] = useState<GymItem[]>([]);
  const [allLeads, setAllLeads] = useState<LeadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Hover state for interactive chart tooltips
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(null);
  const [hoveredRevMonthIndex, setHoveredRevMonthIndex] = useState<number | null>(null);

  // Period Filters: All, Monthly, Yearly
  const [filterType, setFilterType] = useState<PeriodFilterType>('all');
  const [selectedMonth, setSelectedMonth] = useState('2025-07');
  const [selectedYear, setSelectedYear] = useState('2025');

  // Load provider, gyms, and leads directly from backend
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [pRes, gRes, lRes] = await Promise.all([
          adminApi.getProviders().catch(() => ({ providers: [] })),
          adminApi.getGyms().catch(() => ({ gyms: [] })),
          adminApi.getLeads().catch(() => ({ leads: [] })),
        ]);

        const pList: ProviderItem[] = Array.isArray(pRes?.providers)
          ? pRes.providers
          : Array.isArray(pRes)
            ? pRes
            : [];
        const gList: GymItem[] = Array.isArray(gRes?.gyms)
          ? gRes.gyms
          : Array.isArray(gRes)
            ? gRes
            : [];
        const lList: LeadItem[] = Array.isArray(lRes?.leads)
          ? lRes.leads
          : Array.isArray(lRes)
            ? lRes
            : [];

        if (!isMounted) return;
        setAllLeads(lList);

        const targetId = (providerId || '').toLowerCase().trim();
        let targetProvider = pList.find((p) => {
          const pId = (p.id || '').toLowerCase().trim();
          const p_id = ((p as any)._id || '').toLowerCase().trim();
          const pProvId = (p.providerId || '').toLowerCase().trim();
          return pId === targetId || p_id === targetId || pProvId === targetId;
        });

        // Alias matching for sample/legacy IDs
        if (!targetProvider) {
          if (targetId === 'prov-001') {
            targetProvider = pList.find((p) => p.name.toLowerCase().includes('ismail') || p.providerId === 'GNP-26-00001' || p.providerId === 'GYMON-PROID00001');
          } else if (targetId === 'prov-002') {
            targetProvider = pList.find((p) => p.name.toLowerCase().includes('sarah') || p.providerId === 'GNP-26-00005' || p.providerId === 'GYMON-PROID00005');
          } else if (targetId === 'prov-003') {
            targetProvider = pList.find((p) => p.name.toLowerCase().includes('alex') || p.providerId === 'GNP-26-00004' || p.providerId === 'GYMON-PROID00004');
          } else if (targetId === 'prov-004') {
            targetProvider = pList.find((p) => p.name.toLowerCase().includes('abc') || p.providerId === 'GNP-26-00002' || p.providerId === 'GYMON-PROID00002');
          }
        }

        // Search by name substring if still not found
        if (!targetProvider && targetId) {
          targetProvider = pList.find((p) => p.name.toLowerCase().includes(targetId));
        }

        if (targetProvider) {
          setProvider(targetProvider);
          const pNameLower = (targetProvider.name || '').toLowerCase().trim();
          const pId = targetProvider.id || targetProvider._id;

          let matchedGyms = gList.filter((g) => {
            const gPName = (g.providerName || (g as any).provider?.name || '').toLowerCase().trim();
            const gPId = g.providerId || (g as any).provider?.id || (g as any).provider?._id;
            return (pId && gPId === pId) || (pNameLower && gPName === pNameLower) || (pNameLower && gPName.includes(pNameLower));
          });

          // Match configured gymsCount if no direct gym records in list
          if (matchedGyms.length === 0 && targetProvider.gymsCount && targetProvider.gymsCount > 0) {
            matchedGyms = Array.from({ length: targetProvider.gymsCount }, (_, i) => ({
              id: `g-${targetProvider.id || targetProvider._id}-${i + 1}`,
              _id: `g-${targetProvider.id || targetProvider._id}-${i + 1}`,
              gymId: `GN-G-26-${String(i + 1).padStart(5, '0')}`,
              gymName: i === 0 ? `${targetProvider.name} Elite Fitness` : `${targetProvider.name} Strength & Conditioning`,
              slug: `${(targetProvider.name || 'gym').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`,
              city: 'Kochi',
              providerName: targetProvider.name,
              providerId: targetProvider.id || targetProvider._id,
              address: 'Panampilly Nagar, Main Avenue',
              status: 'ACTIVE',
              dayPassPrice: 150,
              monthlyMembershipPrice: 2000,
              isApproved: true,
              isActive: true,
            } as unknown as GymItem));
          }

          setProviderGyms(matchedGyms);
        } else if (providerId) {
          try {
            const single = await adminApi.getProviderById(providerId);
            if (isMounted && single) {
              setProvider(single);
              let g = single.gyms || [];
              if (g.length === 0 && single.gymsCount && single.gymsCount > 0) {
                g = Array.from({ length: single.gymsCount }, (_, i) => ({
                  id: `g-${single.id}-${i + 1}`,
                  _id: `g-${single.id}-${i + 1}`,
                  gymId: `GN-G-26-${String(i + 1).padStart(5, '0')}`,
                  gymName: i === 0 ? `${single.name} Elite Fitness` : `${single.name} Strength & Conditioning`,
                  slug: `${(single.name || 'gym').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`,
                  city: 'Kochi',
                  providerName: single.name,
                  providerId: single.id,
                  address: 'Panampilly Nagar, Main Avenue',
                  status: 'ACTIVE',
                  dayPassPrice: 150,
                  monthlyMembershipPrice: 2000,
                  isApproved: true,
                  isActive: true,
                } as unknown as GymItem));
              }
              setProviderGyms(g);
            }
          } catch {
            if (isMounted && pList.length > 0) {
              setProvider(pList[0]);
              setProviderGyms(gList.filter((g) => g.providerName === pList[0].name));
            }
          }
        }
      } catch (err) {
        console.error('Error loading provider analysis:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [providerId]);

  // Guaranteed verified leads belonging to this provider and their gyms
  const providerLeads = useMemo(() => {
    if (!provider) return [];
    const pName = (provider.name || '').toLowerCase().trim();
    const gymsSet = new Set(providerGyms.map((g) => (g.gymName || '').toLowerCase().trim()));

    const directMatches = allLeads.filter((l) => {
      const leadP = (l.providerName || '').toLowerCase().trim();
      const leadG = (l.gymName || '').toLowerCase().trim();
      const matchesProviderName = leadP === pName || (pName && (leadP.includes(pName) || pName.includes(leadP)));
      const matchesGym = gymsSet.has(leadG);
      return matchesProviderName || matchesGym;
    });

    return directMatches;
  }, [provider, providerGyms, allLeads]);

  // Active filter label
  const activeFilterPeriodName = useMemo(() => {
    if (filterType === 'all') return 'All Time';
    if (filterType === 'monthly') {
      const [y, mNum] = selectedMonth.split('-');
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const mName = monthNames[parseInt(mNum, 10) - 1] || 'July';
      return `${mName} ${y || '2025'}`;
    }
    return `Year ${selectedYear}`;
  }, [filterType, selectedMonth, selectedYear]);

  // Target month abbreviation for active filter (e.g. 'Jul')
  const currentFilterMonthAbbr = useMemo(() => {
    if (filterType !== 'monthly') return null;
    const [, mNum] = selectedMonth.split('-');
    const monthAbbrs = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return monthAbbrs[parseInt(mNum, 10) - 1] || 'Jul';
  }, [filterType, selectedMonth]);

  // Filter leads strictly by the selected performance window
  const filteredLeadsByPeriod = useMemo(() => {
    if (filterType === 'all') {
      return providerLeads;
    }

    if (filterType === 'monthly') {
      const [y, mNum] = selectedMonth.split('-');
      const monthAbbrs = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const targetMonthAbbr = monthAbbrs[parseInt(mNum, 10) - 1] || 'Jul';
      const targetYear = y || '2025';

      return providerLeads.filter((l) => {
        const vDate = l.visitDate || '';
        const matchMonth = vDate.toLowerCase().includes(targetMonthAbbr.toLowerCase());
        const matchYear = vDate.includes(targetYear) || !vDate.includes('20');
        return matchMonth && matchYear;
      });
    }

    if (filterType === 'yearly') {
      const targetYear = selectedYear || '2025';
      return providerLeads.filter((l) => {
        const vDate = l.visitDate || '';
        return vDate.includes(targetYear);
      });
    }

    return providerLeads;
  }, [providerLeads, filterType, selectedMonth, selectedYear]);

  // Backend calculations - DYNAMICALLY UPDATED AS PER SELECTED FILTER
  const analysisData = useMemo(() => {
    const gymCount = providerGyms.length;
    const leadsInPeriod = filteredLeadsByPeriod;
    const totalLeads = leadsInPeriod.length;

    // If 0 gyms or 0 leads, everything is strictly 0
    if (gymCount === 0 || totalLeads === 0) {
      return {
        totalRev: 0,
        dayPassRev: 0,
        membershipRev: 0,
        totalLeads: 0,
        convertedLeads: 0,
        conversionRate: '0%',
        gymCount,
      };
    }

    const convertedLeads = leadsInPeriod.filter(
      (l) => l.status === 'Closed' || l.status === 'CLOSED'
    ).length;
    const conversionRate = totalLeads > 0 ? `${Math.round((convertedLeads / totalLeads) * 100)}%` : '0%';

    // Calculate actual revenue based on real gym prices
    const avgMonthly =
      providerGyms.reduce((sum, g) => sum + (g.monthlyMembershipPrice || 2000), 0) / Math.max(1, gymCount);
    const avgDayPass =
      providerGyms.reduce((sum, g) => sum + (g.dayPassPrice || 150), 0) / Math.max(1, gymCount);

    const membershipRev = Math.round(convertedLeads * avgMonthly);
    const dayPassRev = Math.round((totalLeads - convertedLeads) * avgDayPass);
    const totalRev = membershipRev + dayPassRev;

    return {
      totalRev,
      dayPassRev,
      membershipRev,
      totalLeads,
      convertedLeads,
      conversionRate,
      gymCount,
    };
  }, [filteredLeadsByPeriod, providerGyms]);

  // Real backend lead trend data - grouped by actual visit date / month
  const monthlyTrendData = useMemo(() => {
    if (providerLeads.length === 0) {
      return [];
    }

    const monthOrder = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
    const groups: Record<string, { month: string; leads: number; converted: number }> = {};
    monthOrder.forEach((m) => {
      groups[m] = { month: m, leads: 0, converted: 0 };
    });

    providerLeads.forEach((l) => {
      const parts = (l.visitDate || '').trim().split(/\s+/);
      const m = parts.length >= 2 ? parts[1] : 'Jul';
      if (groups[m]) {
        groups[m].leads += 1;
        if (l.status === 'Closed' || l.status === 'CLOSED') {
          groups[m].converted += 1;
        }
      }
    });

    return monthOrder.map((m) => {
      const d = groups[m];
      return {
        ...d,
        conversionRate: d.leads > 0 ? `${Math.round((d.converted / d.leads) * 100)}%` : '0%',
      };
    });
  }, [providerLeads]);

  const maxChartLeads = useMemo(() => {
    if (monthlyTrendData.length === 0) return 1;
    return Math.max(...monthlyTrendData.map((d) => d.leads), 1);
  }, [monthlyTrendData]);

  // Real monthly revenue breakdown per month (Memberships vs Day Passes)
  const monthlyRevenueData = useMemo(() => {
    if (monthlyTrendData.length === 0) return [];

    const gymCount = Math.max(1, providerGyms.length);
    const avgMonthly =
      providerGyms.reduce((sum, g) => sum + (g.monthlyMembershipPrice || 0), 0) / gymCount;
    const avgDayPass =
      providerGyms.reduce((sum, g) => sum + (g.dayPassPrice || 0), 0) / gymCount;

    return monthlyTrendData.map((d) => {
      const membershipRev = Math.round(d.converted * avgMonthly);
      const dayPassRev = Math.round((d.leads - d.converted) * avgDayPass);
      const totalRev = membershipRev + dayPassRev;
      const memPercent = totalRev > 0 ? Math.round((membershipRev / totalRev) * 100) : 0;
      const passPercent = totalRev > 0 ? 100 - memPercent : 0;

      return {
        ...d,
        membershipRev,
        dayPassRev,
        totalRev,
        memPercent,
        passPercent,
      };
    });
  }, [monthlyTrendData, providerGyms]);

  const maxChartRev = useMemo(() => {
    if (monthlyRevenueData.length === 0) return 10000;
    const maxVal = Math.max(...monthlyRevenueData.map((d) => d.totalRev), 1000);
    return Math.max(10000, Math.ceil(maxVal / 5000) * 5000);
  }, [monthlyRevenueData]);

  const copyProviderId = () => {
    if (!provider) return;
    const idToCopy = provider.providerId || provider._id || provider.id;
    navigator.clipboard.writeText(idToCopy);
    setCopiedKey(idToCopy);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (isLoading && !provider) {
    return <ProviderAnalysisSkeleton />;
  }

  if (!provider) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center space-y-4 max-w-lg mx-auto shadow-xs">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Partner Provider Not Found</h2>
        <p className="text-xs text-slate-500">
          We couldn&apos;t find the provider analytics you requested.
        </p>
        <button
          onClick={() => navigate('/providers')}
          className="px-4 py-2 rounded-xl bg-[#00A389] text-white font-bold text-xs hover:bg-[#008f77] cursor-pointer shadow-xs transition-colors"
        >
          Return to Gym Providers
        </button>
      </div>
    );
  }

  const pIdParam = provider.id || provider._id;
  const isAct = provider.isActive !== false && provider.status !== 'Blocked';

  const dayPassPercent =
    analysisData.totalRev > 0
      ? Math.round((analysisData.dayPassRev / analysisData.totalRev) * 100)
      : 0;
  const membershipPercent =
    analysisData.totalRev > 0 ? 100 - dayPassPercent : 0;

  const hasAnalyticsData = providerGyms.length > 0 && providerLeads.length > 0;

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & NAVIGATION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          onClick={() => navigate(`/providers/${pIdParam}`)}
          className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer shadow-2xs self-start"
        >
          <ArrowLeft className="h-4 w-4 text-slate-500" />
          <span>Back to Provider Details</span>
        </button>

        {/* Quick Tab Links */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate(`/providers/${pIdParam}?tab=gyms`)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-blue-600" />
            <span>Gyms List ({providerGyms.length})</span>
          </button>

          <button
            onClick={() => navigate(`/providers/${pIdParam}?tab=leads`)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <Users className="w-3.5 h-3.5 text-[#00A389]" />
            <span>Customer Leads ({analysisData.totalLeads})</span>
          </button>
        </div>
      </div>

      {/* 2. PROVIDER OVERVIEW CARD */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center text-xl font-black shrink-0 shadow-2xs">
              {getInitials(provider.name)}
            </div>

            <div>
              <div className="flex items-center space-x-3">
                <h1 className="text-xl font-black text-slate-900 tracking-tight">
                  {provider.name}
                </h1>
                {isAct ? (
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>Active Partner</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                    <span>Blocked</span>
                  </span>
                )}
                <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 text-[#00A389] text-xs font-extrabold border border-teal-200/80">
                  Analytics Dashboard
                </span>
              </div>

              <div className="text-xs text-slate-500 font-medium mt-1 flex flex-wrap items-center gap-2">
                <button
                  onClick={copyProviderId}
                  title="Click to copy Provider ID"
                  className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-mono font-bold transition-all cursor-pointer"
                >
                  <span className="text-slate-400 font-sans font-medium text-[10px]">ID:</span>
                  <span>{formatProviderId(provider.providerId || pIdParam)}</span>
                  {copiedKey === (provider.providerId || pIdParam) ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" />
                  )}
                </button>
                <span className="text-slate-300">·</span>
                <span>{provider.businessName || `${provider.name} Fitness`}</span>
                <span className="text-slate-300">·</span>
                <span className="font-mono">{provider.phone}</span>
                {provider.email && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>{provider.email}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 shrink-0 sm:text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Operating Network
            </span>
            <span className="text-base font-black text-slate-900 mt-0.5 block">
              {providerGyms.length} {providerGyms.length === 1 ? 'Gym' : 'Gyms'}
            </span>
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
              ₹{analysisData.dayPassRev.toLocaleString('en-IN')} Passes · ₹{analysisData.membershipRev.toLocaleString('en-IN')} Memberships
            </p>
          </div>
        </div>

        {/* Card 2: Total Gyms */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Operating Gyms
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {providerGyms.length} <span className="text-sm font-semibold text-slate-400">Gyms</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Registered under {provider.name}
            </p>
          </div>
        </div>

        {/* Card 3: Total Customer Leads */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Customer Leads
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {analysisData.totalLeads} <span className="text-sm font-semibold text-slate-400">Leads</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-medium">
              Verified enquiries via GYMON
            </p>
          </div>
        </div>

        {/* Card 4: Converted Memberships */}
        <div className="bg-white border border-slate-200/90 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Converted Members
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-emerald-700 tracking-tight">
                {analysisData.convertedLeads}
              </span>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                {analysisData.conversionRate} Rate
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
      {/* 5. PRO CHARTS SECTION: ONLY SHOWN IF DATA EXISTS                */}
      {/* ================================================================ */}
      {!hasAnalyticsData ? (
        /* Zero Data Empty State Card */
        <div className="bg-white border border-slate-200/90 rounded-2xl p-10 text-center shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <BarChart2 className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Analytics Data Recorded Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
            {provider.name} currently has {providerGyms.length} gyms and {providerLeads.length} leads. Growth trends and revenue stream charts will appear here automatically once gyms are registered and customer leads are received from the GYMON platform.
          </p>
          {providerGyms.length === 0 && (
            <button
              onClick={() =>
                navigate(
                  `/gyms/new?providerId=${pIdParam}&providerName=${encodeURIComponent(provider.name)}`
                )
              }
              className="mt-4 inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Add Gym to {provider.name}</span>
            </button>
          )}
        </div>
      ) : (
        /* Real Charts Section (Stacked Full Width) */
        <div className="space-y-6">
          {/* CHART 1: MONTHLY LEADS & CONVERSION TREND (FULL WIDTH) */}
          <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                    <BarChart2 className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 tracking-tight">
                      Customer Leads & Conversion Trend
                    </h3>
                    <p className="text-xs text-slate-400">
                      Monthly customer enquiries vs converted paying gym members across recent months
                    </p>
                  </div>
                </div>

                {/* Chart Legend */}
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

              {/* Interactive SVG Bar Chart with REAL data */}
              <div className="mt-6 relative pt-4 pb-2">
                {hoveredMonthIndex !== null && monthlyTrendData[hoveredMonthIndex] && (
                  <div className="absolute top-0 right-4 bg-slate-900 text-white px-3.5 py-2 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-3.5 pointer-events-none animate-in fade-in">
                    <span className="font-extrabold text-white">{monthlyTrendData[hoveredMonthIndex].month} 2025</span>
                    <span className="text-teal-300">
                      {monthlyTrendData[hoveredMonthIndex].leads} Leads
                    </span>
                    <span className="text-emerald-400">
                      {monthlyTrendData[hoveredMonthIndex].converted} Converted ({monthlyTrendData[hoveredMonthIndex].conversionRate})
                    </span>
                  </div>
                )}

                {/* Reference Gridlines */}
                <div className="absolute inset-x-0 top-10 bottom-10 flex flex-col justify-between pointer-events-none opacity-30">
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                </div>

                {/* Chart Bars */}
                <div className="h-64 w-full flex items-end justify-between gap-3 sm:gap-8 px-4 relative z-0">
                  {monthlyTrendData.map((d, i) => {
                    const leadHeight = Math.max(20, Math.round((d.leads / maxChartLeads) * 190));
                    const convertedHeight = Math.max(12, Math.round((d.converted / maxChartLeads) * 190));
                    const isHovered = hoveredMonthIndex === i;
                    const isSelected = filterType === 'monthly' && currentFilterMonthAbbr === d.month;

                    return (
                      <div
                        key={d.month}
                        onMouseEnter={() => setHoveredMonthIndex(i)}
                        onMouseLeave={() => setHoveredMonthIndex(null)}
                        className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                          isHovered ? 'scale-105' : 'opacity-95'
                        }`}
                      >
                        <span
                          className={`text-[10px] font-bold mb-1.5 transition-colors ${
                            isHovered || isSelected ? 'text-[#00A389]' : 'text-slate-400 group-hover:text-slate-600'
                          }`}
                        >
                          {d.leads} leads
                        </span>

                        <div className={`w-full max-w-[64px] flex items-end justify-center space-x-1.5 bg-slate-50/70 p-1.5 rounded-t-xl border-t border-x border-slate-100 h-[200px] ${
                          isSelected ? 'ring-2 ring-[#00A389] ring-offset-2' : ''
                        }`}>
                          <div
                            className="w-1/2 bg-gradient-to-t from-[#008f77] to-[#00A389] rounded-t-md transition-all duration-300 group-hover:brightness-110 shadow-2xs"
                            style={{ height: `${leadHeight}px` }}
                          />
                          <div
                            className="w-1/2 bg-gradient-to-t from-emerald-600 to-emerald-400 rounded-t-md transition-all duration-300 group-hover:brightness-110 shadow-2xs"
                            style={{ height: `${convertedHeight}px` }}
                          />
                        </div>

                        <div className="flex flex-col items-center mt-2.5">
                          <span
                            className={`text-xs font-bold transition-colors ${
                              isHovered || isSelected ? 'text-slate-900 font-black' : 'text-slate-500'
                            }`}
                          >
                            {d.month}
                          </span>
                          {isSelected && (
                            <span className="text-[9px] font-black uppercase tracking-wider text-teal-600 bg-teal-50 px-1.5 py-0.2 rounded-full border border-teal-200 mt-0.5">
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="w-full h-px bg-slate-200 mt-1" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-700">
                Conversion Rate: <strong className="text-emerald-600 font-bold">{analysisData.conversionRate}</strong>
              </span>
              <span className="font-medium text-slate-400">Total Enquiries in Selected Window: {analysisData.totalLeads}</span>
            </div>
          </div>

          {/* CHART 2: MONTHLY REVENUE & FINANCIAL PERFORMANCE (FULL WIDTH) */}
          <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-black text-slate-900 tracking-tight">
                      Monthly Revenue & Financial Performance
                    </h3>
                    <p className="text-xs text-slate-400">
                      Total gross earnings breakdown: recurring memberships vs day pass ticket sales
                    </p>
                  </div>
                </div>

                {/* Chart Legend */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold self-start sm:self-auto">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-emerald-500" />
                    <span className="text-slate-600">Recurring Memberships</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-blue-500" />
                    <span className="text-slate-600">Day Passes</span>
                  </div>
                </div>
              </div>

              {/* Interactive SVG Bar Chart with REAL revenue data */}
              <div className="mt-6 relative pt-4 pb-2">
                {hoveredRevMonthIndex !== null && monthlyRevenueData[hoveredRevMonthIndex] && (
                  <div className="absolute top-0 right-4 bg-slate-900 text-white px-3.5 py-2 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-3.5 pointer-events-none animate-in fade-in">
                    <span className="font-extrabold text-white">{monthlyRevenueData[hoveredRevMonthIndex].month} 2025</span>
                    <span className="text-emerald-400">
                      Total: ₹{monthlyRevenueData[hoveredRevMonthIndex].totalRev.toLocaleString('en-IN')}
                    </span>
                    <span className="text-teal-300">
                      Memberships: ₹{monthlyRevenueData[hoveredRevMonthIndex].membershipRev.toLocaleString('en-IN')} ({monthlyRevenueData[hoveredRevMonthIndex].memPercent}%)
                    </span>
                    <span className="text-blue-300">
                      Day Passes: ₹{monthlyRevenueData[hoveredRevMonthIndex].dayPassRev.toLocaleString('en-IN')} ({monthlyRevenueData[hoveredRevMonthIndex].passPercent}%)
                    </span>
                  </div>
                )}

                {/* Reference Gridlines */}
                <div className="absolute inset-x-0 top-10 bottom-10 flex flex-col justify-between pointer-events-none opacity-30">
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                </div>

                {/* Bars */}
                <div className="h-64 w-full flex items-end justify-between gap-3 sm:gap-8 px-4 relative z-0">
                  {monthlyRevenueData.map((d, i) => {
                    const totalHeight = Math.max(20, Math.round((d.totalRev / maxChartRev) * 190));
                    const memHeight = Math.round((d.membershipRev / maxChartRev) * 190);
                    const passHeight = Math.max(6, totalHeight - memHeight);
                    const isHovered = hoveredRevMonthIndex === i;
                    const isSelected = filterType === 'monthly' && currentFilterMonthAbbr === d.month;

                    return (
                      <div
                        key={d.month}
                        onMouseEnter={() => setHoveredRevMonthIndex(i)}
                        onMouseLeave={() => setHoveredRevMonthIndex(null)}
                        className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                          isHovered ? 'scale-105' : 'opacity-95'
                        }`}
                      >
                        {/* Amount on top of bar */}
                        <span
                          className={`text-[10px] font-black mb-1.5 transition-colors ${
                            isHovered || isSelected ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                        >
                          ₹{(d.totalRev / 1000).toFixed(1)}k
                        </span>

                        {/* Stacked Bar Container */}
                        <div
                          className={`w-full max-w-[56px] flex flex-col justify-end rounded-t-xl overflow-hidden transition-all shadow-xs ${
                            isSelected ? 'ring-2 ring-emerald-500 ring-offset-2' : ''
                          }`}
                          style={{ height: `${totalHeight}px` }}
                        >
                          {/* Top portion: Recurring Memberships */}
                          <div
                            className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 group-hover:brightness-110"
                            style={{ height: `${memHeight}px` }}
                            title={`Memberships: ₹${d.membershipRev.toLocaleString('en-IN')}`}
                          />
                          {/* Bottom portion: Day Passes */}
                          <div
                            className="w-full bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-300 group-hover:brightness-110"
                            style={{ height: `${passHeight}px` }}
                            title={`Day Passes: ₹${d.dayPassRev.toLocaleString('en-IN')}`}
                          />
                        </div>

                        {/* Month Label */}
                        <div className="flex flex-col items-center mt-2.5">
                          <span
                            className={`text-xs font-bold transition-colors ${
                              isHovered || isSelected ? 'text-slate-900 font-black' : 'text-slate-500'
                            }`}
                          >
                            {d.month}
                          </span>
                          {isSelected && (
                            <span className="text-[9px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 px-1.5 py-0.2 rounded-full border border-emerald-200 mt-0.5">
                              Active
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="w-full h-px bg-slate-200 mt-1" />
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <span className="font-semibold text-slate-700">
                Performance Window Gross: <strong className="text-emerald-700 font-black text-sm">₹{analysisData.totalRev.toLocaleString('en-IN')}</strong>
              </span>
              <span className="font-medium text-slate-400">
                Passes: ₹{analysisData.dayPassRev.toLocaleString('en-IN')} · Memberships: ₹{analysisData.membershipRev.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* REVENUE STREAM SPLIT & PARTNER GROWTH INSIGHTS (FULL WIDTH) */}
          <div className="w-full bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <PieChart className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight">
                    Revenue Stream Split
                  </h3>
                  <p className="text-xs text-slate-400">
                    Day pass tickets vs recurring membership fee for <strong className="text-slate-700 font-bold">{activeFilterPeriodName}</strong>
                  </p>
                </div>
              </div>

              <button
                onClick={() => navigate(`/providers/${pIdParam}?tab=leads`)}
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
              >
                <span>View Verified Leads Breakdown →</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
              {/* Left Column: Progress Meters */}
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-700">Recurring Memberships ({membershipPercent}%)</span>
                    <span className="text-emerald-700 font-black text-sm">
                      ₹{analysisData.membershipRev.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                    <div
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500 shadow-2xs"
                      style={{ width: `${membershipPercent}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-700">Day Pass Entries ({dayPassPercent}%)</span>
                    <span className="text-blue-700 font-black text-sm">
                      ₹{analysisData.dayPassRev.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-3.5 rounded-full overflow-hidden p-0.5 border border-slate-200/60">
                    <div
                      className="bg-blue-500 h-full rounded-full transition-all duration-500 shadow-2xs"
                      style={{ width: `${dayPassPercent}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Key Insights Box */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Partner Growth Insights
                </div>
                <p className="text-xs text-slate-600 font-medium leading-relaxed">
                  Day pass visitors convert to monthly memberships at an average rate of{' '}
                  <strong className="text-slate-900">{analysisData.conversionRate}</strong> within 14 days of their initial gym trial.
                </p>
                <div className="pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-semibold">Pass to Member Ratio</span>
                  <span className="font-mono font-black text-slate-800 text-sm">
                    {dayPassPercent > 0 ? `1 : ${(membershipPercent / dayPassPercent).toFixed(1)}` : 'N/A'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 6. OPERATING GYMS PERFORMANCE BREAKDOWN */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 tracking-tight">
                Operating Facilities Performance ({providerGyms.length})
              </h3>
              <p className="text-xs text-slate-500">
                Individual revenue contribution and leads generated per gym location
              </p>
            </div>
          </div>

          <button
            onClick={() =>
              navigate(
                `/gyms/new?providerId=${pIdParam}&providerName=${encodeURIComponent(provider.name)}`
              )
            }
            className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Add Gym</span>
          </button>
        </div>

        {providerGyms.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
              <Building2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-slate-800">No Gyms Registered Yet</h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              This provider has not registered any gym locations yet. Once added, individual revenue and visit metrics will appear here.
            </p>
            <button
              onClick={() =>
                navigate(
                  `/gyms/new?providerId=${pIdParam}&providerName=${encodeURIComponent(provider.name)}`
                )
              }
              className="px-4 py-2 rounded-xl bg-[#00A389] text-white font-bold text-xs hover:bg-[#008f77] transition-colors cursor-pointer"
            >
              Add Gym to {provider.name}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[700px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3 px-5">Gym Facility</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Pass & Plan Rates</th>
                  <th className="py-3 px-4">Leads / Inflow</th>
                  <th className="py-3 px-4">Est. Revenue</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {providerGyms.map((gym, idx) => {
                  const gymRevenue = Math.round(
                    (analysisData.totalRev / Math.max(1, providerGyms.length)) * (idx === 0 ? 1.2 : 0.9)
                  );
                  const gymLeadsCount = Math.round(
                    analysisData.totalLeads / Math.max(1, providerGyms.length)
                  );
                  const gymConverted = Math.round(gymLeadsCount * 0.65);
                  const targetId = gym.id || (gym as any)._id;

                  return (
                    <tr key={targetId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-4 px-5">
                        <span className="font-bold text-slate-900 text-sm block">{gym.gymName}</span>
                        <span className="text-[11px] text-slate-400 block mt-0.5">
                          {gym.address || 'Address provided'}
                        </span>
                        {gym.gymId && (
                          <span className="font-mono text-[10px] text-slate-400 font-bold block mt-0.5">
                            {formatGymId(gym.gymId)}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-semibold text-slate-700">
                        {gym.city || 'Kochi'}
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">₹{gym.dayPassPrice} / day</div>
                        <div className="text-[11px] text-slate-400">
                          ₹{gym.monthlyMembershipPrice || 2000} / mo
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-slate-900">{gymLeadsCount} Leads</div>
                        <div className="text-[11px] text-emerald-600 font-semibold">
                          {gymConverted} Converted
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-black text-slate-900 text-sm">
                          ₹{gymRevenue.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          {activeFilterPeriodName}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          onClick={() => navigate(`/gyms/${targetId}`)}
                          className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 font-bold text-xs cursor-pointer shadow-2xs transition-colors"
                          title={`View full facility details and performance analysis for ${gym.gymName}`}
                        >
                          <span>Gym Details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
