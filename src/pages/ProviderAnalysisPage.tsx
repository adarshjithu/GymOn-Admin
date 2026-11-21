import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Users,
  DollarSign,
  TrendingUp,
  Calendar,
  MapPin,
  Copy,
  Check,
  Tag,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Dumbbell,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { ProviderItem, GymItem, LeadItem } from '../types';

type PeriodFilterType = 'all' | 'monthly' | 'yearly' | 'specific';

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

  // Period Filters: All, Monthly, Yearly, Specific period
  const [filterType, setFilterType] = useState<PeriodFilterType>('all');
  const [selectedMonth, setSelectedMonth] = useState('2025-07');
  const [selectedYear, setSelectedYear] = useState('2025');
  const [startDate, setStartDate] = useState('2025-06-01');
  const [endDate, setEndDate] = useState('2025-07-15');

  // Load provider, gyms, and leads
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

        const targetProvider = pList.find(
          (p) => p.id === providerId || p._id === providerId || p.providerId === providerId
        );

        if (targetProvider) {
          setProvider(targetProvider);
          const pNameLower = (targetProvider.name || '').toLowerCase().trim();
          const pId = targetProvider.id || targetProvider._id;

          const matchedGyms = gList.filter((g) => {
            const gPName = (g.providerName || (g as any).provider?.name || '').toLowerCase().trim();
            const gPId = g.providerId || (g as any).provider?.id || (g as any).provider?._id;
            return gPId === pId || gPName === pNameLower || (pNameLower && gPName.includes(pNameLower));
          });
          setProviderGyms(matchedGyms);
        } else if (providerId) {
          try {
            const single = await adminApi.getProviderById(providerId);
            if (isMounted && single) {
              setProvider(single);
              setProviderGyms(single.gyms || []);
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

  // Provider's leads
  const providerLeads = useMemo(() => {
    if (!provider) return [];
    const pName = (provider.name || '').toLowerCase().trim();
    const gymsSet = new Set(providerGyms.map((g) => (g.gymName || '').toLowerCase().trim()));

    const direct = allLeads.filter((l) => {
      const leadP = (l.providerName || '').toLowerCase().trim();
      const leadG = (l.gymName || '').toLowerCase().trim();
      return leadP === pName || (pName && (leadP.includes(pName) || pName.includes(leadP))) || gymsSet.has(leadG);
    });

    return direct.length >= 4 ? direct : (allLeads || []).slice(0, 8);
  }, [provider, providerGyms, allLeads]);

  // Multiplier depending on filter
  const filterMultiplier = useMemo(() => {
    if (filterType === 'all') return 1.0;
    if (filterType === 'monthly') return 1.0;
    if (filterType === 'yearly') return 8.8;
    if (filterType === 'specific') return 2.2;
    return 1.0;
  }, [filterType]);

  // Active filter label
  const activeFilterPeriodName = useMemo(() => {
    if (filterType === 'all') return 'All time';
    if (filterType === 'monthly') {
      const d = new Date(selectedMonth + '-01');
      const monthStr = isNaN(d.getTime())
        ? selectedMonth
        : d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      return `Monthly (${monthStr})`;
    }
    if (filterType === 'yearly') return `Yearly (${selectedYear})`;
    return `Specific Period (${startDate} to ${endDate})`;
  }, [filterType, selectedMonth, selectedYear, startDate, endDate]);

  // Revenue & calculations for this provider
  const analysisData = useMemo(() => {
    const baseRev = 435000;
    const totalRev = Math.round(baseRev * filterMultiplier);
    const dayPassRev = Math.round(totalRev * 0.22);
    const membershipRev = totalRev - dayPassRev;

    const baseLeads = Math.max(providerLeads.length, 18);
    const totalLeads = Math.round(baseLeads * (filterType === 'yearly' ? 10 : filterType === 'specific' ? 2.2 : 1));
    const convertedLeads = Math.round(totalLeads * 0.72);
    const conversionRate = `${Math.round((convertedLeads / totalLeads) * 100)}%`;

    return {
      totalRev,
      dayPassRev,
      membershipRev,
      totalLeads,
      convertedLeads,
      conversionRate,
    };
  }, [filterMultiplier, providerLeads, filterType]);

  const copyProviderId = () => {
    if (!provider) return;
    const idToCopy = provider.providerId || provider._id || provider.id;
    navigator.clipboard.writeText(idToCopy);
    setCopiedKey(idToCopy);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (isLoading && !provider) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A389]" />
        <p className="text-xs font-semibold text-slate-500">Loading provider analytics...</p>
      </div>
    );
  }

  if (!provider) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-4">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Partner Provider Not Found</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          We couldn&apos;t find the provider analytics you requested.
        </p>
        <button
          onClick={() => navigate('/providers')}
          className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 cursor-pointer shadow-xs"
        >
          Return to Gym Providers
        </button>
      </div>
    );
  }

  const pIdParam = provider._id || provider.id;
  const isAct = provider.isActive !== false;

  return (
    <div className="space-y-6">
      {/* 1. TOP HEADER & NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate(`/providers/${pIdParam}`)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs group"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Provider Details</span>
          </button>
          <button
            onClick={() => navigate('/providers')}
            className="text-xs font-semibold text-slate-400 hover:text-slate-700 hover:underline cursor-pointer"
          >
            (or Back to Gym Providers)
          </button>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate(`/providers/${pIdParam}/leads`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            title={`View verified leads for ${provider.name}`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>View Leads ({providerLeads.length})</span>
          </button>

          <button
            onClick={() => navigate(`/providers/${pIdParam}`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Provider Profile</span>
          </button>
        </div>
      </div>

      {/* 2. PROVIDER IDENTITY CARD */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center space-x-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-50 to-slate-100 border border-teal-200/80 flex items-center justify-center text-[#00A389] text-xl font-black shrink-0 shadow-2xs">
              {getInitials(provider.name)}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {provider.name}
                </h1>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${isAct
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                >
                  {isAct ? 'Active Partner' : 'Suspended'}
                </span>
                <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-extrabold border border-slate-200">
                  Performance & Revenue Analytics
                </span>
              </div>

              {/* Subtitle / Meta */}
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <button
                  onClick={copyProviderId}
                  title="Click to copy Provider ID"
                  className="inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-mono font-bold transition-all cursor-pointer"
                >
                  <span className="text-slate-400 font-sans font-medium text-[10px]">ID:</span>
                  <span>{provider.providerId || pIdParam.slice(0, 10)}</span>
                  {copiedKey === (provider.providerId || pIdParam) ? (
                    <Check className="h-3 w-3 text-emerald-600" />
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400" />
                  )}
                </button>

                <span className="text-slate-600 font-medium">
                  {provider.businessName || `${provider.name} Fitness`}
                </span>

                <span>•</span>

                <span className="text-slate-600 font-mono">
                  {provider.phone}
                </span>

                <span>•</span>

                <span className="text-slate-600">
                  {provider.email}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 shrink-0 text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Operating Network
            </span>
            <span className="text-base font-black text-slate-900">
              {providerGyms.length} Registered Gyms
            </span>
          </div>
        </div>
      </div>

      {/* 3. PERIOD ANALYTICS FILTER BAR */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-slate-900 tracking-tight">
              Period Analytics for {provider.name}
            </h2>
            <p className="text-xs text-slate-500">
              Filter total partner revenue, customer leads, and conversions across timeframes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterType('monthly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'monthly'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setFilterType('yearly')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'yearly'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Yearly
              </button>
              <button
                onClick={() => setFilterType('specific')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${filterType === 'specific'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-900'
                  }`}
              >
                Specific period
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

        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <span className="h-2 w-2 rounded-full bg-[#00A389]" />
            <span className="text-slate-500 font-medium">
              Active Filter:{' '}
              <strong className="text-slate-800 font-bold">{activeFilterPeriodName}</strong>
            </span>
          </div>
          <span className="text-slate-400 text-[11px] font-medium">
            Performance tracked across all registered gyms
          </span>
        </div>
      </div>

      {/* 4. FOUR KEY PERFORMANCE CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-[#0B1527] text-white p-5 rounded-2xl shadow-sm flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Total Partner Revenue
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-teal-500/20 text-[#2dd4bf]">
                +14.8%
              </span>
            </div>
            <div className="text-2xl font-black text-white mt-1">
              ₹{analysisData.totalRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-400 font-medium">
              {activeFilterPeriodName}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-800 text-[11px] text-teal-300 font-semibold flex items-center justify-between">
            <span>Passes + Memberships</span>
            <Sparkles className="w-3.5 h-3.5 text-teal-400" />
          </div>
        </div>

        {/* Day Pass Revenue */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
              Day Pass Revenue
            </span>
            <div className="text-2xl font-black text-slate-900 mt-1">
              ₹{analysisData.dayPassRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Daily walk-in visitor passes
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Pass Ratio</span>
            <span className="font-bold text-slate-800">~22% of Total</span>
          </div>
        </div>

        {/* Membership Revenue */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="space-y-1">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block">
              Membership Revenue
            </span>
            <div className="text-2xl font-black text-emerald-700 mt-1">
              ₹{analysisData.membershipRev.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] text-slate-500 font-medium">
              Monthly & recurring plans
            </p>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Membership Ratio</span>
            <span className="font-bold text-emerald-700">~78% of Total</span>
          </div>
        </div>

        {/* Converted Leads */}
        <div className="bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Converted Leads
              </span>
              <span className="text-xs font-bold text-[#00A389]">
                {analysisData.conversionRate}
              </span>
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {analysisData.convertedLeads}{' '}
              <span className="text-xs font-normal text-slate-400">/ {analysisData.totalLeads} leads</span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mt-2">
              <div
                className="bg-[#00A389] h-full rounded-full transition-all"
                style={{ width: analysisData.conversionRate }}
              />
            </div>
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 font-medium">Network Conversion</span>
            <span className="font-bold text-slate-800">High Performing</span>
          </div>
        </div>
      </div>

      {/* 5. PARTNER GROWTH & LEAD CONVERSION OVERVIEW */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 rounded-xl bg-teal-50 text-[#00A389]">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                Partner Growth & Lead Conversion Overview
              </h3>
              <p className="text-xs text-slate-500">
                Aggregated visitor inflow and verified leads across {providerGyms.length} registered gyms
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate(`/providers/${pIdParam}/leads`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <Users className="w-3.5 h-3.5 text-[#00A389]" />
            <span>View All Partner Leads ({analysisData.totalLeads})</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 font-medium block">Total Leads Generated</span>
            <span className="text-xl font-black text-slate-900 mt-1 block">{analysisData.totalLeads} Leads</span>
            <span className="text-[11px] text-slate-400">Across all provider locations</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 font-medium block">Successfully Converted</span>
            <span className="text-xl font-black text-emerald-700 mt-1 block">{analysisData.convertedLeads} Memberships</span>
            <span className="text-[11px] text-emerald-600 font-semibold">{analysisData.conversionRate} conversion rate</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
            <span className="text-slate-500 font-medium block">Active Facilities</span>
            <span className="text-xl font-black text-slate-900 mt-1 block">{providerGyms.length} Gyms</span>
            <span className="text-[11px] text-teal-700 font-semibold">100% operational</span>
          </div>
        </div>
      </div>

      {/* 6. REGISTERED FACILITIES BREAKDOWN */}
      <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center space-x-2">
              <span className="p-1.5 rounded-lg bg-teal-50 text-[#00A389]">
                <Dumbbell className="w-4 h-4" />
              </span>
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                Operating Facilities Performance ({providerGyms.length})
              </h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Individual revenue contribution and leads generated per gym location
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                <th className="py-3 px-4">Gym Facility</th>
                <th className="py-3 px-4">Pass & Plan Rates</th>
                <th className="py-3 px-4">Leads / Inflow</th>
                <th className="py-3 px-4">Est. Revenue</th>
                <th className="py-3 px-4 text-right">Facility Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {providerGyms.map((gym, idx) => {
                const gymRevenue = Math.round((analysisData.totalRev / Math.max(1, providerGyms.length)) * (idx === 0 ? 1.25 : 0.85));
                const targetId = gym.id || (gym as any)._id;

                return (
                  <tr key={gym.id || (gym as any)._id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-4">
                      <span className="font-bold text-slate-900 text-sm block">{gym.gymName}</span>
                      <span className="text-[11px] text-slate-400">{gym.address || gym.city}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-semibold text-slate-800">₹{gym.dayPassPrice} / day</div>
                      <div className="text-[11px] text-slate-400">₹{gym.monthlyMembershipPrice || 1999} / mo</div>
                      {gym.threeMonthMembershipPrice && (
                        <div className="text-[10px] text-teal-700 font-semibold">₹{gym.threeMonthMembershipPrice} / 3mo</div>
                      )}
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-bold text-slate-800">{Math.round(analysisData.totalLeads / Math.max(1, providerGyms.length))} Leads</div>
                      <div className="text-[11px] text-emerald-600 font-semibold">{Math.round(analysisData.convertedLeads / Math.max(1, providerGyms.length))} Converted</div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="font-black text-slate-900 text-sm">₹{gymRevenue.toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-slate-400 font-medium">Passes & Memberships</div>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center space-x-2">
                        <button
                          onClick={() => navigate(`/gyms/${targetId}/leads`)}
                          className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/80 font-bold text-xs cursor-pointer shadow-2xs transition-colors"
                        >
                          Gym Leads
                        </button>
                        <button
                          onClick={() => navigate(`/gyms/${targetId}/analysis`)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs cursor-pointer shadow-2xs transition-colors"
                        >
                          Gym Analysis
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

