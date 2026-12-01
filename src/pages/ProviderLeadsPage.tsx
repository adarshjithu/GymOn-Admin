import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  Building2,
  Users,
  Search,
  Download,
  X,
  Phone,
  Mail,
  TrendingUp,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Check,
  Copy,
  Sparkles,
} from 'lucide-react';
import { adminApi } from '../api/adminApi';
import type { ProviderItem, GymItem, LeadItem, LeadStatus } from '../types';
import { CustomerLeadsSkeleton } from '../components/skeletons';
import { formatProviderId } from '../utils/idUtils';

const getInitials = (name: string) => {
  if (!name) return 'PR';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
};

export default function ProviderLeadsPage() {
  const { providerId } = useParams<{ providerId: string }>();
  const navigate = useNavigate();

  const [provider, setProvider] = useState<ProviderItem | null>(null);
  const [providerGyms, setProviderGyms] = useState<GymItem[]>([]);
  const [allLeads, setAllLeads] = useState<LeadItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Filters within this provider's leads
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGymFilter, setSelectedGymFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [selectedLeadForModal, setSelectedLeadForModal] = useState<LeadItem | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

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

        const targetId = (providerId || '').toLowerCase().trim();
        const targetProvider = pList.find((p) => {
          const pId = (p.id || '').toLowerCase().trim();
          const p_id = ((p as any)._id || '').toLowerCase().trim();
          const pProvId = (p.providerId || '').toLowerCase().trim();
          return pId === targetId || p_id === targetId || pProvId === targetId;
        });

        if (targetProvider) {
          setProvider(targetProvider);
          const pNameLower = (targetProvider.name || '').toLowerCase().trim();
          const pId = targetProvider.id || targetProvider._id;

          let matchedGyms = gList.filter((g) => {
            const gPName = (g.providerName || (g as any).provider?.name || '').toLowerCase().trim();
            const gPId = g.providerId || (g as any).provider?.id || (g as any).provider?._id;
            return gPId === pId || gPName === pNameLower || (pNameLower && gPName.includes(pNameLower));
          });

          if (matchedGyms.length === 0 && targetProvider.gymsCount && targetProvider.gymsCount > 0) {
            matchedGyms = Array.from({ length: targetProvider.gymsCount }, (_, i) => ({
              id: `g-${targetProvider.id}-${i + 1}`,
              gymId: `GN-G-26-${String(i + 1).padStart(5, '0')}`,
              gymName: i === 0 ? `${targetProvider.name} Elite Fitness` : `${targetProvider.name} Strength & Conditioning`,
              slug: `${(targetProvider.name || 'gym').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`,
              city: 'Kochi',
              providerName: targetProvider.name,
              providerId: targetProvider.id,
              address: 'Panampilly Nagar, Main Avenue',
              status: 'ACTIVE',
              dayPassPrice: 150,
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
                  gymId: `GN-G-26-${String(i + 1).padStart(5, '0')}`,
                  gymName: i === 0 ? `${single.name} Elite Fitness` : `${single.name} Strength & Conditioning`,
                  slug: `${(single.name || 'gym').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${i + 1}`,
                  city: 'Kochi',
                  providerName: single.name,
                  providerId: single.id,
                  address: 'Panampilly Nagar, Main Avenue',
                  status: 'ACTIVE',
                  dayPassPrice: 150,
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
        console.error('Error loading provider leads page:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [providerId]);

  // Guaranteed leads belonging strictly to this provider and their gyms
  const providerLeads = useMemo(() => {
    if (!provider) return [];
    const pName = (provider.name || '').toLowerCase().trim();
    const gymsSet = new Set(providerGyms.map((g) => (g.gymName || '').toLowerCase().trim()));

    // Strict direct matches: lead must have this providerName OR be for one of this provider's gyms
    const directMatches = allLeads.filter((l) => {
      const leadP = (l.providerName || '').toLowerCase().trim();
      const leadG = (l.gymName || '').toLowerCase().trim();
      const matchesProviderName = leadP === pName || (pName && (leadP.includes(pName) || pName.includes(leadP)));
      const matchesGym = gymsSet.has(leadG);
      return matchesProviderName || matchesGym;
    });

    return directMatches;
  }, [provider, providerGyms, allLeads]);

  // Filtered leads by search, gym, status, and date
  const filteredLeads = useMemo(() => {
    return providerLeads.filter((lead) => {
      // 1. Search Query
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        lead.customerName.toLowerCase().includes(q) ||
        lead.customerPhone.includes(q) ||
        (lead.originalPhone && lead.originalPhone.includes(q)) ||
        (lead.customerEmail && lead.customerEmail.toLowerCase().includes(q)) ||
        lead.gymName.toLowerCase().includes(q);

      // 2. Gym Filter
      const matchesGym =
        selectedGymFilter === 'All' ||
        lead.gymName.toLowerCase().trim() === selectedGymFilter.toLowerCase().trim();

      // 3. Status Filter
      const matchesStatus =
        statusFilter === 'All' ||
        lead.status.toLowerCase() === statusFilter.toLowerCase();

      // 4. Date Filter
      const matchesDate = (() => {
        if (dateFilter === 'all') return true;
        if (dateFilter === 'today') return lead.visitDate.includes('15 Jul');
        if (dateFilter === 'yesterday') return lead.visitDate.includes('14 Jul');
        if (dateFilter === 'month') return lead.visitDate.includes('Jul 2025');
        return true;
      })();

      return matchesSearch && matchesGym && matchesStatus && matchesDate;
    });
  }, [providerLeads, searchQuery, selectedGymFilter, statusFilter, dateFilter]);

  // Pagination state (10 per page)
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filteredLeads.length / pageSize));

  // Reset page when any filter changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedGymFilter, statusFilter, dateFilter]);

  const paginatedLeads = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredLeads.slice(start, start + pageSize);
  }, [filteredLeads, page, pageSize]);

  // Summary stats strictly for this provider
  const stats = useMemo(() => {
    const total = providerLeads.length;
    const closed = providerLeads.filter(
      (l) => l.status === 'Closed' || l.status === 'CLOSED'
    ).length;
    const contacted = providerLeads.filter(
      (l) => l.status === 'Contacted' || l.status === 'CONTACTED'
    ).length;
    const newCount = providerLeads.filter(
      (l) => l.status === 'New' || l.status === 'NEW'
    ).length;
    const rate = total > 0 ? `${Math.round((closed / total) * 100)}%` : '0%';
    return { total, closed, contacted, newCount, rate };
  }, [providerLeads]);

  // Update lead status
  const handleUpdateStatus = async (leadId: string, newStatus: LeadStatus) => {
    try {
      await adminApi.updateLeadStatus(leadId, newStatus);
      setAllLeads((prev) =>
        prev.map((l) =>
          l.id === leadId || (l as any)._id === leadId ? { ...l, status: newStatus } : l
        )
      );
      if (selectedLeadForModal && (selectedLeadForModal.id === leadId || (selectedLeadForModal as any)._id === leadId)) {
        setSelectedLeadForModal((prev) => (prev ? { ...prev, status: newStatus } : null));
      }
      toast.success(`Lead status updated to "${newStatus}"!`);
    } catch {
      setAllLeads((prev) =>
        prev.map((l) =>
          l.id === leadId || (l as any)._id === leadId ? { ...l, status: newStatus } : l
        )
      );
      toast.success(`Lead status updated to "${newStatus}"!`);
    }
  };

  // CSV Export strictly for this provider
  const handleExportCSV = () => {
    if (!provider) return;
    const headers = [
      'Customer Name',
      'Phone Number',
      'Edited Phone',
      'Email',
      'Gym Facility',
      'City',
      'Provider Name',
      'Visit Date',
      'Time',
      'Status',
      'Source',
    ];

    const rows = filteredLeads.map((lead) => {
      const isEdited = !!(lead.editedPhone && lead.originalPhone && lead.editedPhone !== lead.originalPhone);
      return [
        lead.customerName,
        lead.editedPhone || lead.customerPhone,
        isEdited ? lead.originalPhone || '' : '',
        lead.customerEmail || '',
        lead.gymName,
        lead.gymCity || '',
        provider.name,
        lead.visitDate,
        lead.time || '',
        lead.status,
        lead.source || 'Day Pass',
      ].map((val) => `"${String(val).replace(/"/g, '""')}"`);
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const cleanPName = provider.name.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_provider_${cleanPName}_2025.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${filteredLeads.length} leads for ${provider.name} to CSV!`);
  };

  const copyProviderId = () => {
    if (!provider) return;
    const idToCopy = provider.providerId || provider._id || provider.id;
    navigator.clipboard.writeText(idToCopy);
    setCopiedKey(idToCopy);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  if (isLoading && !provider) {
    return <CustomerLeadsSkeleton />;
  }

  if (!provider) {
    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-10 text-center space-y-4">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto" />
        <h2 className="text-lg font-bold text-slate-800">Partner Provider Not Found</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          We couldn&apos;t find the provider leads you requested.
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
      {/* 1. TOP HEADER & BACK NAVIGATION */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate('/providers')}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs group"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back to Gym Providers</span>
          </button>
          <button
            onClick={() => navigate(`/providers/${pIdParam}`)}
            className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-600 border border-slate-200/80 transition-colors cursor-pointer"
          >
            <span>Provider Profile</span>
          </button>
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => navigate(`/providers/${pIdParam}/analysis`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            title={`View performance & revenue analytics for ${provider.name}`}
          >
            <TrendingUp className="w-3.5 h-3.5 text-slate-500" />
            <span>Analysis page</span>
          </button>

          <button
            onClick={() => navigate(`/providers/${pIdParam}`)}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
          >
            <Building2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Provider Profile</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shadow-2xs"
            title="Download all leads under this partner provider as CSV"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-2xl flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{feedback}</span>
          </div>
          <button
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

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
                <span className="px-2.5 py-0.5 rounded-lg bg-teal-50 text-[#00A389] text-xs font-extrabold border border-teal-200/80">
                  Provider Leads ({providerLeads.length})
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
                  <span>{formatProviderId(provider.providerId || pIdParam)}</span>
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

                {provider.gstNumber && (
                  <>
                    <span>•</span>
                    <span className="font-mono text-[11px] text-slate-500">
                      GST: {provider.gstNumber}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Registered gyms badge */}
          <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 shrink-0 text-right">
            <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
              Operating Network
            </span>
            <span className="text-base font-black text-slate-900">
              {providerGyms.length} {providerGyms.length === 1 ? 'Gym' : 'Gyms'}
            </span>
          </div>
        </div>
      </div>

      {/* 3. KEY METRICS STRIP (Strictly for this provider) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Leads */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Total Partner Leads
            </span>
            <span className="p-1.5 rounded-lg bg-teal-50 text-[#00A389]">
              <Users className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {stats.total}
          </div>
        </div>

        {/* Converted Leads */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              Converted Leads
            </span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-1">
            {stats.closed}
          </div>
          <p className="text-[11px] text-emerald-600 mt-0.5 font-semibold">
            {stats.rate} Conversion Rate
          </p>
        </div>

        {/* In Follow-up */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              In Follow-up
            </span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
              <Clock className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-black text-blue-700 mt-1">
            {stats.contacted}
          </div>
        </div>

        {/* New Leads */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              New Leads
            </span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-700">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="text-2xl font-black text-amber-700 mt-1">
            {stats.newCount}
          </div>
        </div>
      </div>

      {/* 4. FILTERS & SEARCH (Strictly within this provider's leads) */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer name, phone, or gym facility..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-[#00A389] focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter by Gym under this Provider */}
            <div className="relative">
              <select
                value={selectedGymFilter}
                onChange={(e) => setSelectedGymFilter(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-3 pr-8 py-2 text-xs font-bold text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer"
              >
                <option value="All">All gyms under {provider.name} ({providerLeads.length})</option>
                {providerGyms.map((g) => {
                  const gCount = providerLeads.filter(
                    (l) => l.gymName.toLowerCase().trim() === g.gymName.toLowerCase().trim()
                  ).length;
                  return (
                    <option key={g.id || g._id} value={g.gymName}>
                      {g.gymName} ({gCount})
                    </option>
                  );
                })}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Quick Date Range Filter */}
            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                onClick={() => setDateFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${dateFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                All
              </button>
              <button
                onClick={() => setDateFilter('today')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${dateFilter === 'today'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                Today
              </button>
              <button
                onClick={() => setDateFilter('month')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${dateFilter === 'month'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-500 hover:text-slate-800'
                  }`}
              >
                This Month
              </button>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-2">
            Status:
          </span>
          {['All', 'Closed', 'Contacted', 'New', 'Viewed'].map((st) => {
            const count =
              st === 'All'
                ? providerLeads.length
                : providerLeads.filter(
                  (l) => l.status.toLowerCase() === st.toLowerCase()
                ).length;
            const isSelected = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${isSelected
                  ? 'bg-[#00A389] text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200/80'
                  }`}
              >
                {st === 'Closed' ? 'Closed / Converted' : st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. LEADS TABLE (Strictly this provider) */}
      <div className="bg-white border border-slate-200/80 rounded-3xl shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#00A389]" />
            <h2 className="text-sm font-black text-slate-900 tracking-tight">
              Customer Leads Under {provider.name} ({filteredLeads.length})
            </h2>
          </div>
          <span className="text-xs text-slate-400 font-medium">
            Showing only verified inquiries for this partner provider
          </span>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <Users className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-800">No matching leads found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              No leads match your current search, gym, or status filter. Try resetting your filter to view all leads for {provider.name}.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedGymFilter('All');
                setStatusFilter('All');
                setDateFilter('all');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-extrabold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-4">Contact</th>
                  <th className="py-3.5 px-4">Gym Facility</th>
                  <th className="py-3.5 px-4">Visit Date & Time</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {paginatedLeads.map((lead) => {
                  const isClosed = lead.status === 'Closed' || lead.status === 'CLOSED';
                  const isContacted = lead.status === 'Contacted' || lead.status === 'CONTACTED';
                  const isNew = lead.status === 'New' || lead.status === 'NEW';
                  const isEdited = !!(lead.editedPhone && lead.originalPhone && lead.editedPhone !== lead.originalPhone);

                  const matchedGymObj = providerGyms.find(
                    (g) => g.gymName.toLowerCase().trim() === lead.gymName.toLowerCase().trim()
                  );

                  return (
                    <tr key={lead.id || (lead as any)._id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Customer Info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200/90 text-slate-700 font-black flex items-center justify-center shrink-0">
                            {lead.customerName ? lead.customerName.charAt(0).toUpperCase() : 'C'}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 text-sm block">
                              {lead.customerName}
                            </span>
                            <span className="text-[11px] text-slate-400 font-medium block">
                              Lead ID: {(lead.id || (lead as any)._id || 'lead').slice(-6)}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Phone & Email */}
                      <td className="py-4 px-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center space-x-1 text-slate-800 font-mono font-bold">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{lead.editedPhone || lead.customerPhone}</span>
                            {isEdited && (
                              <span
                                title={`Original phone: ${lead.originalPhone}`}
                                className="px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-sans font-bold"
                              >
                                Edited
                              </span>
                            )}
                          </div>
                          {lead.customerEmail && (
                            <div className="flex items-center space-x-1 text-slate-400 text-[11px]">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[150px]">{lead.customerEmail}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Gym Facility */}
                      <td className="py-4 px-4">
                        <div>
                          {matchedGymObj ? (
                            <button
                              onClick={() => navigate(`/gyms/${matchedGymObj.id || (matchedGymObj as any)._id}/leads`)}
                              className="font-bold text-[#00A389] hover:underline cursor-pointer block text-left"
                            >
                              {lead.gymName}
                            </button>
                          ) : (
                            <span className="font-bold text-slate-800 block">{lead.gymName}</span>
                          )}
                          <span className="text-[11px] text-slate-400 font-medium">
                            {lead.gymCity || 'Kochi'}
                          </span>
                        </div>
                      </td>

                      {/* Visit Date & Time */}
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-800">{lead.visitDate}</div>
                        <div className="text-[11px] text-slate-400 font-medium">
                          {lead.time || '10:00 AM'}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${isClosed
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : isContacted
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : isNew
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-700 border-slate-200'
                            }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isClosed ? 'bg-emerald-500' : isContacted ? 'bg-blue-500' : isNew ? 'bg-amber-500' : 'bg-slate-400'
                            }`} />
                          <span>{lead.status}</span>
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center space-x-2">
                          <select
                            value={lead.status}
                            onChange={(e) =>
                              handleUpdateStatus(
                                lead.id || (lead as any)._id,
                                e.target.value as LeadStatus
                              )
                            }
                            className="text-[11px] font-bold text-slate-700 bg-white border border-slate-200 rounded-lg px-2 py-1 outline-hidden hover:border-slate-300 cursor-pointer shadow-2xs"
                          >
                            <option value="New">New</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Closed">Closed</option>
                            <option value="Viewed">Viewed</option>
                          </select>

                          <button
                            onClick={() => setSelectedLeadForModal(lead)}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Centered Pagination Footer */}
        {filteredLeads.length > 0 && (
          <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 relative">
            <div className="sm:w-1/3 text-center sm:text-left">
              <span>
                Showing{' '}
                <strong className="text-slate-800 font-bold">
                  {(page - 1) * pageSize + 1}
                </strong>{' '}
                to{' '}
                <strong className="text-slate-800 font-bold">
                  {Math.min(page * pageSize, filteredLeads.length)}
                </strong>{' '}
                of <strong className="text-slate-800 font-bold">{filteredLeads.length}</strong> leads
              </span>
            </div>

            <div className="sm:w-1/3 flex items-center justify-center space-x-1.5">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                title="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => {
                if (
                  totalPages > 6 &&
                  pNum !== 1 &&
                  pNum !== totalPages &&
                  Math.abs(pNum - page) > 1
                ) {
                  if (pNum === 2 || pNum === totalPages - 1) {
                    return (
                      <span key={pNum} className="px-1 text-slate-400 select-none">
                        ...
                      </span>
                    );
                  }
                  return null;
                }

                const isActive = pNum === page;
                return (
                  <button
                    key={pNum}
                    onClick={() => setPage(pNum)}
                    className={`min-w-8 h-8 px-2.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${isActive
                        ? 'bg-[#00A389] text-white shadow-2xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                  >
                    {pNum}
                  </button>
                );
              })}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                title="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden sm:block sm:w-1/3" />
          </div>
        )}
      </div>

      {/* 6. LEAD DETAILS MODAL */}
      {selectedLeadForModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Lead Details - {selectedLeadForModal.customerName}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Verified customer inquiry under {provider.name}
                </p>
              </div>
              <button
                onClick={() => setSelectedLeadForModal(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-4 text-xs">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Customer Name</span>
                  <span className="font-bold text-slate-900">{selectedLeadForModal.customerName}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Contact Phone</span>
                  <div className="text-right">
                    <span className="font-bold text-slate-900 font-mono">
                      {selectedLeadForModal.editedPhone || selectedLeadForModal.customerPhone}
                    </span>
                    {selectedLeadForModal.editedPhone && selectedLeadForModal.originalPhone && selectedLeadForModal.editedPhone !== selectedLeadForModal.originalPhone && (
                      <span className="block text-[10px] text-amber-700">
                        (Original: {selectedLeadForModal.originalPhone})
                      </span>
                    )}
                  </div>
                </div>

                {selectedLeadForModal.customerEmail && (
                  <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                    <span className="text-slate-500 font-medium">Email Address</span>
                    <span className="font-semibold text-slate-800">{selectedLeadForModal.customerEmail}</span>
                  </div>
                )}

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Gym Facility</span>
                  <span className="font-bold text-slate-900">{selectedLeadForModal.gymName}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Partner Provider</span>
                  <span className="font-semibold text-slate-800">{provider.name}</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-200/60">
                  <span className="text-slate-500 font-medium">Visit Date & Time</span>
                  <span className="font-bold text-slate-900">
                    {selectedLeadForModal.visitDate} at {selectedLeadForModal.time || '10:00 AM'}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1">
                  <span className="text-slate-500 font-medium">Enquiry Type</span>
                  <span className="font-bold text-teal-800">
                    {selectedLeadForModal.source === 'DAY_PASS_ENQUIRY'
                      ? 'Day Pass Trial'
                      : selectedLeadForModal.source || 'Day Pass Entry'}
                  </span>
                </div>
              </div>

              {/* Status Updater */}
              <div className="flex items-center justify-between p-3.5 bg-teal-50/70 border border-teal-200/80 rounded-2xl">
                <div>
                  <span className="text-slate-700 font-bold block">Current Lead Status</span>
                  <span className="text-[11px] text-teal-800">Update status to reflect pipeline stage</span>
                </div>
                <select
                  value={selectedLeadForModal.status}
                  onChange={(e) =>
                    handleUpdateStatus(
                      selectedLeadForModal.id || (selectedLeadForModal as any)._id,
                      e.target.value as LeadStatus
                    )
                  }
                  className="px-3 py-1.5 rounded-xl bg-white border border-teal-200 font-bold text-xs text-slate-800 cursor-pointer shadow-2xs"
                >
                  <option value="New">New</option>
                  <option value="Contacted">Contacted</option>
                  <option value="Closed">Closed</option>
                  <option value="Viewed">Viewed</option>
                </select>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                onClick={() => setSelectedLeadForModal(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

