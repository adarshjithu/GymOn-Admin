import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Dumbbell,
  Building2,
  Users,
  CreditCard,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  TrendingUp,
  ArrowRight,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { GymItem, ProviderItem, LeadItem } from '../types';
import type { DateFilterValue } from '../types/analytics';
import { computeDashboardAnalytics, generateSparkline } from '../utils/dashboardAnalytics';
import { DashboardSkeleton } from '../components/skeletons';

// Dashboard Subcomponents
import DashboardHeader from '../components/dashboard/DashboardHeader';
import KpiOverviewSection from '../components/dashboard/KpiOverviewSection';
import RevenueAreaChart from '../components/dashboard/RevenueAreaChart';
import AdminAttentionCentre from '../components/dashboard/AdminAttentionCentre';
import ProviderRegistrationChart from '../components/dashboard/ProviderRegistrationChart';
import LeadGenerationChart from '../components/dashboard/LeadGenerationChart';
import LeadConversionFunnel from '../components/dashboard/LeadConversionFunnel';
import TopGymsTable from '../components/dashboard/TopGymsTable';
import TopProvidersTable from '../components/dashboard/TopProvidersTable';
import RecentLeadsTable from '../components/dashboard/RecentLeadsTable';

const DEFAULT_FILTER: DateFilterValue = { range: 'all' };

export default function Dashboard() {
  const navigate = useNavigate();
  const [gyms, setGyms] = useState<GymItem[]>([]);
  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [feedback, setFeedback] = useState<string | null>(null);

  // Independent Date Filter States for Every Section
  const [gymsFilter, setGymsFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [providersFilter, setProvidersFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [leadsFilter, setLeadsFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [revenueFilter, setRevenueFilter] = useState<DateFilterValue>(DEFAULT_FILTER);

  const [revChartFilter, setRevChartFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [provRegFilter, setProvRegFilter] = useState<DateFilterValue>(DEFAULT_FILTER);

  const [leadGenFilter, setLeadGenFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [leadFunnelFilter, setLeadFunnelFilter] = useState<DateFilterValue>(DEFAULT_FILTER);

  const [topGymsFilter, setTopGymsFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [topProvsFilter, setTopProvsFilter] = useState<DateFilterValue>(DEFAULT_FILTER);
  const [recentLeadsFilter, setRecentLeadsFilter] = useState<DateFilterValue>(DEFAULT_FILTER);

  // Fetch real platform data
  const loadData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const [gymsRes, provsRes, leadsRes] = await Promise.all([
        adminApi.getGyms(),
        adminApi.getProviders(),
        adminApi.getLeads(),
      ]);

      const gymList = Array.isArray(gymsRes?.gyms)
        ? gymsRes.gyms
        : Array.isArray(gymsRes)
        ? gymsRes
        : [];
      const provList = Array.isArray(provsRes?.providers)
        ? provsRes.providers
        : Array.isArray(provsRes)
        ? provsRes
        : [];
      const leadList = Array.isArray(leadsRes?.leads)
        ? leadsRes.leads
        : Array.isArray(leadsRes)
        ? leadsRes
        : [];

      setGyms(gymList);
      setProviders(provList);
      setLeads(leadList);
      setLastUpdated(new Date());

      if (isRefresh) {
        toast.success('Dashboard metrics refreshed successfully.');
      }
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      toast.error(err?.message || 'Failed to load dashboard data.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Global Reset All Filters handler
  const handleResetAllFilters = () => {
    setGymsFilter(DEFAULT_FILTER);
    setProvidersFilter(DEFAULT_FILTER);
    setLeadsFilter(DEFAULT_FILTER);
    setRevenueFilter(DEFAULT_FILTER);
    setRevChartFilter(DEFAULT_FILTER);
    setProvRegFilter(DEFAULT_FILTER);
    setLeadGenFilter(DEFAULT_FILTER);
    setLeadFunnelFilter(DEFAULT_FILTER);
    setTopGymsFilter(DEFAULT_FILTER);
    setTopProvsFilter(DEFAULT_FILTER);
    setRecentLeadsFilter(DEFAULT_FILTER);

    toast.success('All section filters restored to default.');
  };

  // ==================== SECTION COMPUTATIONS (Independent) ====================
  // Row 1: Gym Overview
  const gymsAnalytics = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, gymsFilter),
    [gyms, providers, leads, gymsFilter]
  );

  // Row 2: Provider Overview
  const providersAnalytics = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, providersFilter),
    [gyms, providers, leads, providersFilter]
  );

  // Row 3: Lead Overview
  const leadsAnalytics = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, leadsFilter),
    [gyms, providers, leads, leadsFilter]
  );

  // Row 4: Revenue Overview
  const revenueAnalytics = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, revenueFilter),
    [gyms, providers, leads, revenueFilter]
  );

  // Row 5: Revenue Chart Analytics
  const revChartData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, revChartFilter),
    [gyms, providers, leads, revChartFilter]
  );

  // Row 6: Provider Registration Chart Analytics
  const provRegData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, provRegFilter),
    [gyms, providers, leads, provRegFilter]
  );

  // Row 8: Lead Generation Line Chart
  const leadGenData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, leadGenFilter),
    [gyms, providers, leads, leadGenFilter]
  );

  // Row 8: Lead Conversion Funnel
  const leadFunnelData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, leadFunnelFilter),
    [gyms, providers, leads, leadFunnelFilter]
  );

  // Row 10: Top Gyms Table
  const topGymsData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, topGymsFilter),
    [gyms, providers, leads, topGymsFilter]
  );

  // Row 10: Top Providers Table
  const topProvsData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, topProvsFilter),
    [gyms, providers, leads, topProvsFilter]
  );

  // Row 11: Recent Leads Table
  const recentLeadsData = useMemo(
    () => computeDashboardAnalytics(gyms, providers, leads, recentLeadsFilter),
    [gyms, providers, leads, recentLeadsFilter]
  );

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  // Format last updated text
  const lastUpdatedText = `Updated ${lastUpdated.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })}`;

  return (
    <div className="space-y-6 pb-12">
      {/* =========================================================================
          1. DASHBOARD HEADER
         ========================================================================= */}
      <DashboardHeader
        lastUpdatedText={lastUpdatedText}
        isRefreshing={isRefreshing}
        onRefresh={() => loadData(true)}
        onResetAllFilters={handleResetAllFilters}
      />

      {/* Quick Action Navigation Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/gyms?status=pending')}
          className="inline-flex items-center space-x-2.5 px-4 py-2.5 rounded-xl bg-white border border-amber-200 hover:border-amber-300 hover:bg-amber-50/60 text-xs font-bold text-slate-800 shadow-xs transition-all cursor-pointer group"
        >
          <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Clock className="h-3.5 w-3.5" />
          </span>
          <span>Pending Gym Verification</span>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-100 text-amber-800">
            {gymsAnalytics.gyms.pending}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-amber-600 group-hover:translate-x-0.5 transition-transform" />
        </button>

        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="inline-flex items-center space-x-2.5 px-4 py-2.5 rounded-xl bg-white border border-teal-200 hover:border-[#00A389] hover:bg-teal-50/50 text-xs font-bold text-slate-800 shadow-xs transition-all cursor-pointer group"
        >
          <span className="w-6 h-6 rounded-lg bg-teal-50 text-[#00A389] flex items-center justify-center shrink-0">
            <Users className="h-3.5 w-3.5" />
          </span>
          <span>Leads</span>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-teal-50 text-[#00A389] border border-teal-200/70">
            {leadsAnalytics.leads.total}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-[#00A389] group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:text-emerald-950 font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* =========================================================================
          ROW 1: GYM OVERVIEW (3 Compact KPI Cards)
         ========================================================================= */}
      <KpiOverviewSection
        title="Section A – Gym Overview"
        subtitle="Onboarded gym locations, active facilities and verification queue"
        icon={<Dumbbell className="w-4 h-4 text-[#00A389]" />}
        dateFilter={gymsFilter}
        onDateFilterChange={setGymsFilter}
        cards={[
          {
            data: {
              title: 'Total Gyms',
              value: gymsAnalytics.gyms.total,
              numericValue: gymsAnalytics.gyms.total,
              growth: gymsAnalytics.gyms.growth,
              colorScheme: 'blue',
              sparkline: generateSparkline(gymsAnalytics.gyms.total, gymsAnalytics.gyms.growth),
              redirectUrl: '/gyms',
              tooltip: 'Click to view all registered gyms',
            },
            icon: <Dumbbell className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Active Gyms',
              value: gymsAnalytics.gyms.active,
              numericValue: gymsAnalytics.gyms.active,
              growth: gymsAnalytics.gyms.growth,
              colorScheme: 'green',
              sparkline: generateSparkline(gymsAnalytics.gyms.active, gymsAnalytics.gyms.growth),
              redirectUrl: '/gyms?status=approved',
              tooltip: 'Click to view live and approved gyms',
            },
            icon: <ShieldCheck className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Pending Gyms',
              value: gymsAnalytics.gyms.pending,
              numericValue: gymsAnalytics.gyms.pending,
              growth: 0,
              colorScheme: 'orange',
              sparkline: generateSparkline(gymsAnalytics.gyms.pending, 0),
              redirectUrl: '/gyms?status=pending',
              tooltip: 'Click to inspect pending gym reviews',
            },
            icon: <Clock className="w-4 h-4" />,
          },
        ]}
      />

      {/* =========================================================================
          ROW 2: PROVIDER OVERVIEW (3 Compact KPI Cards)
         ========================================================================= */}
      <KpiOverviewSection
        title="Section B – Provider Overview"
        subtitle="Partner fitness brands, active operators and suspended accounts"
        icon={<Building2 className="w-4 h-4 text-indigo-600" />}
        dateFilter={providersFilter}
        onDateFilterChange={setProvidersFilter}
        cards={[
          {
            data: {
              title: 'Total Providers',
              value: providersAnalytics.providers.total,
              numericValue: providersAnalytics.providers.total,
              growth: providersAnalytics.providers.growth,
              colorScheme: 'purple',
              sparkline: generateSparkline(
                providersAnalytics.providers.total,
                providersAnalytics.providers.growth
              ),
              redirectUrl: '/providers',
              tooltip: 'Click to view all partner providers',
            },
            icon: <Building2 className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Active Providers',
              value: providersAnalytics.providers.active,
              numericValue: providersAnalytics.providers.active,
              growth: providersAnalytics.providers.growth,
              colorScheme: 'green',
              sparkline: generateSparkline(
                providersAnalytics.providers.active,
                providersAnalytics.providers.growth
              ),
              redirectUrl: '/providers?status=Active',
              tooltip: 'Click to view active providers',
            },
            icon: <CheckCircle2 className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Inactive / Blocked',
              value: providersAnalytics.providers.inactive,
              numericValue: providersAnalytics.providers.inactive,
              growth: 0,
              colorScheme: 'red',
              sparkline: generateSparkline(providersAnalytics.providers.inactive, 0),
              redirectUrl: '/providers?status=Blocked',
              tooltip: 'Click to view blocked or suspended providers',
            },
            icon: <ShieldAlert className="w-4 h-4" />,
          },
        ]}
      />

      {/* =========================================================================
          ROW 3: LEAD OVERVIEW (3 Compact KPI Cards)
         ========================================================================= */}
      <KpiOverviewSection
        title="Section C – Lead Overview"
        subtitle="Customer visit inquiries, paying members and conversion velocity"
        icon={<Users className="w-4 h-4 text-blue-600" />}
        dateFilter={leadsFilter}
        onDateFilterChange={setLeadsFilter}
        cards={[
          {
            data: {
              title: 'Total Leads',
              value: leadsAnalytics.leads.total,
              numericValue: leadsAnalytics.leads.total,
              growth: leadsAnalytics.leads.growth,
              colorScheme: 'blue',
              sparkline: generateSparkline(
                leadsAnalytics.leads.total,
                leadsAnalytics.leads.growth
              ),
              redirectUrl: '/leads',
              tooltip: 'Click to view all customer inquiries',
            },
            icon: <Users className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Converted Leads',
              value: leadsAnalytics.leads.converted,
              numericValue: leadsAnalytics.leads.converted,
              growth: leadsAnalytics.leads.growth,
              colorScheme: 'green',
              sparkline: generateSparkline(
                leadsAnalytics.leads.converted,
                leadsAnalytics.leads.growth
              ),
              redirectUrl: '/leads?status=closed',
              tooltip: 'Click to view converted customer leads',
            },
            icon: <CheckCircle2 className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Lead Conversion Rate',
              value: `${leadsAnalytics.leads.conversionRate}%`,
              numericValue: leadsAnalytics.leads.conversionRate,
              growth: leadsAnalytics.leads.growth,
              colorScheme: 'purple',
              sparkline: generateSparkline(
                leadsAnalytics.leads.conversionRate,
                leadsAnalytics.leads.growth
              ),
              redirectUrl: '/leads',
              tooltip: 'Percentage of leads successfully converted',
            },
            icon: <TrendingUp className="w-4 h-4" />,
          },
        ]}
      />

      {/* =========================================================================
          ROW 4: REVENUE OVERVIEW (3 Compact KPI Cards)
         ========================================================================= */}
      <KpiOverviewSection
        title="Section D – Revenue Overview"
        subtitle="Verified ticket earnings, recurring memberships and financial performance"
        icon={<CreditCard className="w-4 h-4 text-emerald-600" />}
        dateFilter={revenueFilter}
        onDateFilterChange={setRevenueFilter}
        cards={[
          {
            data: {
              title: revenueFilter.range === 'all' ? 'Total Revenue' : 'Period Revenue',
              value: `₹${revenueAnalytics.revenue.periodRevenue.toLocaleString('en-IN')}`,
              numericValue: revenueAnalytics.revenue.periodRevenue,
              growth: revenueAnalytics.revenue.growth,
              isCurrency: true,
              colorScheme: 'green',
              sparkline: generateSparkline(
                revenueAnalytics.revenue.periodRevenue,
                revenueAnalytics.revenue.growth
              ),
              redirectUrl: '/analysis',
              tooltip: 'Actual gross revenue from verified transactions',
            },
            icon: <CreditCard className="w-4 h-4" />,
          },
          {
            data: {
              title: 'Monthly Revenue',
              value: `₹${revenueAnalytics.revenue.monthlyRevenue.toLocaleString('en-IN')}`,
              numericValue: revenueAnalytics.revenue.monthlyRevenue,
              growth: revenueAnalytics.revenue.growth,
              isCurrency: true,
              colorScheme: 'blue',
              sparkline: generateSparkline(
                revenueAnalytics.revenue.monthlyRevenue,
                revenueAnalytics.revenue.growth
              ),
              redirectUrl: '/analysis',
              tooltip: 'Fixed calendar monthly revenue',
            },
            icon: <Calendar className="w-4 h-4" />,
          },
          {
            data: {
              title: "Today's Revenue",
              value: `₹${revenueAnalytics.revenue.todayRevenue.toLocaleString('en-IN')}`,
              numericValue: revenueAnalytics.revenue.todayRevenue,
              growth: 0,
              isCurrency: true,
              colorScheme: 'purple',
              sparkline: generateSparkline(revenueAnalytics.revenue.todayRevenue, 0),
              redirectUrl: '/analysis',
              tooltip: 'Fixed calendar revenue booked today',
            },
            icon: <Clock className="w-4 h-4" />,
          },
        ]}
      />

      {/* =========================================================================
          ROW 5: REVENUE ANALYTICS & ADMIN ATTENTION CENTRE
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8">
          <RevenueAreaChart
            data={revChartData.revenueTrend}
            dateFilter={revChartFilter}
            onDateFilterChange={setRevChartFilter}
            totalPeriodRevenue={revChartData.revenue.periodRevenue}
            growthPercentage={revChartData.revenue.growth}
          />
        </div>
        <div className="lg:col-span-4 flex flex-col">
          <AdminAttentionCentre data={revChartData.attentionCentre} />
        </div>
      </div>

      {/* =========================================================================
          ROW 6: PROVIDER REGISTRATIONS
         ========================================================================= */}
      <ProviderRegistrationChart
        data={provRegData.providerRegistrationsTrend}
        dateFilter={provRegFilter}
        onDateFilterChange={setProvRegFilter}
        growthPercentage={provRegData.providers.growth}
      />

      {/* =========================================================================
          ROW 7: LEAD GENERATION ANALYTICS & LEAD CONVERSION ANALYTICS
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LeadGenerationChart
          data={leadGenData.leadGenerationTrend}
          dateFilter={leadGenFilter}
          onDateFilterChange={setLeadGenFilter}
          totalLeads={leadGenData.leads.total}
          convertedLeads={leadGenData.leads.converted}
          growthPercentage={leadGenData.leads.growth}
        />
        <LeadConversionFunnel
          stages={leadFunnelData.leadConversionJourney}
          dateFilter={leadFunnelFilter}
          onDateFilterChange={setLeadFunnelFilter}
        />
      </div>

      {/* =========================================================================
          ROW 10: TOP PERFORMING GYMS & TOP PERFORMING PROVIDERS
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TopGymsTable
          data={topGymsData.topGyms}
          dateFilter={topGymsFilter}
          onDateFilterChange={setTopGymsFilter}
        />
        <TopProvidersTable
          data={topProvsData.topProviders}
          dateFilter={topProvsFilter}
          onDateFilterChange={setTopProvsFilter}
        />
      </div>

      {/* =========================================================================
          ROW 11: RECENT LEAD ENQUIRIES
         ========================================================================= */}
      <RecentLeadsTable
        data={recentLeadsData.recentLeads}
        dateFilter={recentLeadsFilter}
        onDateFilterChange={setRecentLeadsFilter}
      />
    </div>
  );
}
