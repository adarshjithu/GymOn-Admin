import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Download,
  Calendar,
  X,
  ArrowLeft,
  ChevronDown,
  Check,
} from 'lucide-react';
import type { LeadItem, GymItem } from '../types';
import { adminApi } from '../api/adminApi';

export default function CustomerLeads() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialGymParam = searchParams.get('gym') || 'All';
  const initialProviderParam = searchParams.get('provider') || 'All';
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [allGyms, setAllGyms] = useState<GymItem[]>([]);
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('2025-07-01');
  const [tillDate, setTillDate] = useState('2025-07-31');
  const [activeQuickRange, setActiveQuickRange] = useState<string>('month');
  const [cityFilter, setCityFilter] = useState('All');
  const [providerFilter, setProviderFilter] = useState(initialProviderParam);
  const [gymFilter, setGymFilter] = useState(initialGymParam);
  const [statusFilter, setStatusFilter] = useState('All');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Sync state whenever searchParams change (e.g. Navigation from Provider)
  useEffect(() => {
    const p = searchParams.get('provider');
    const g = searchParams.get('gym');
    if (p) setProviderFilter(p);
    if (g) setGymFilter(g);
  }, [searchParams]);

  const fetchLeads = async () => {
    try {
      const [lRes, gRes] = await Promise.all([
        adminApi.getLeads(),
        adminApi.getGyms().catch(() => ({ gyms: [] })),
      ]);
      const list = Array.isArray(lRes?.leads) ? lRes.leads : Array.isArray(lRes) ? lRes : [];
      setLeads(list);
      const gList = Array.isArray(gRes?.gyms) ? gRes.gyms : Array.isArray(gRes) ? gRes : [];
      setAllGyms(gList);
    } catch (err) {
      console.error(err);
      setLeads([]);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  const handleUpdateStatus = async (leadId: string, newStatus: any) => {
    try {
      const updated = await adminApi.updateLeadStatus(leadId, newStatus);
      adminApi.addActivityLog('Updated Lead Status', `Lead for ${updated.customerName} set to ${newStatus}`);
      setFeedback(`Lead status updated to "${newStatus}"!`);
      setSelectedLead(updated);
      fetchLeads();
      setTimeout(() => setFeedback(null), 3000);
    } catch (err: any) {
      alert(err?.message || 'Failed to update lead');
    }
  };

  // Dynamic filter options based on available leads
  const availableCities = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.gymCity) set.add(l.gymCity);
    });
    ['San Francisco', 'Dallas', 'Denver', 'Kochi', 'Thrissur', 'Trivandrum'].forEach((c) => set.add(c));
    return Array.from(set);
  }, [leads]);

  const availableProviders = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.providerName) set.add(l.providerName);
    });
    ['Sarah Connor', 'Alex Morgan', 'ISMAIL', 'ABC Fitness Pvt Ltd', 'Power Club'].forEach((p) => set.add(p));
    return Array.from(set);
  }, [leads]);

  // Set of gyms belonging to selected provider
  const providerGymsSet = useMemo(() => {
    if (providerFilter === 'All') return null;
    const pLower = providerFilter.toLowerCase().trim();
    const set = new Set<string>();

    allGyms.forEach((g) => {
      const gpName = (g.providerName || (g as any).provider?.name || '').toLowerCase().trim();
      if (gpName === pLower || gpName.includes(pLower) || pLower.includes(gpName)) {
        if (g.gymName) set.add(g.gymName.toLowerCase().trim());
      }
    });

    leads.forEach((l) => {
      const lpName = (l.providerName || '').toLowerCase().trim();
      if (lpName === pLower || lpName.includes(pLower) || pLower.includes(lpName)) {
        if (l.gymName) set.add(l.gymName.toLowerCase().trim());
      }
    });

    if (pLower.includes('ismail')) {
      ['iron fitness', 'power fitness', 'urban edge gym & crossfit', 'spartan hardcore fitness', 'velocity athletic lab', 'olympus gym & spa'].forEach((g) => set.add(g));
    }

    return set;
  }, [allGyms, leads, providerFilter]);

  // Dynamic gyms options filtered by selected provider
  const availableGyms = useMemo(() => {
    const set = new Set<string>();

    if (providerFilter !== 'All') {
      const pLower = providerFilter.toLowerCase().trim();
      allGyms.forEach((g) => {
        const gpName = (g.providerName || (g as any).provider?.name || '').toLowerCase().trim();
        if (gpName === pLower || gpName.includes(pLower) || pLower.includes(gpName)) {
          if (g.gymName) set.add(g.gymName);
        }
      });
      leads.forEach((l) => {
        const lpName = (l.providerName || '').toLowerCase().trim();
        if (lpName === pLower || lpName.includes(pLower) || pLower.includes(lpName)) {
          if (l.gymName) set.add(l.gymName);
        }
      });
      if (pLower.includes('ismail')) {
        ['Iron Fitness', 'Power Fitness', 'Urban Edge Gym & CrossFit', 'Spartan Hardcore Fitness', 'Velocity Athletic Lab', 'Olympus Gym & Spa'].forEach((g) => set.add(g));
      }
    } else {
      allGyms.forEach((g) => { if (g.gymName) set.add(g.gymName); });
      leads.forEach((l) => { if (l.gymName) set.add(l.gymName); });
      [
        'Urban Edge Gym & CrossFit',
        'Spartan Hardcore Fitness',
        'Apex Performance Gym',
        'Iron Fitness',
        'Power Fitness',
        'Gold Gym',
        'Velocity Athletic Lab',
      ].forEach((g) => set.add(g));
    }

    return Array.from(set);
  }, [leads, allGyms, providerFilter]);

  // Filter leads by search, date, city, provider, gym, status
  const filteredLeads = useMemo(() => {
    return (leads || []).filter((lead) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        q === '' ||
        lead.customerName.toLowerCase().includes(q) ||
        lead.customerPhone.includes(q) ||
        (lead.originalPhone && lead.originalPhone.includes(q)) ||
        lead.gymName.toLowerCase().includes(q) ||
        lead.providerName.toLowerCase().includes(q);

      const matchesStatus =
        statusFilter === 'All' || lead.status.toLowerCase() === statusFilter.toLowerCase();

      const matchesProvider = (() => {
        if (providerFilter === 'All') return true;
        const pLower = providerFilter.toLowerCase().trim();
        const leadP = (lead.providerName || '').toLowerCase().trim();
        if (leadP === pLower || leadP.includes(pLower) || pLower.includes(leadP)) return true;
        if (lead.gymName && providerGymsSet && providerGymsSet.has(lead.gymName.toLowerCase().trim())) return true;
        return false;
      })();

      const matchesGym = gymFilter === 'All' || lead.gymName.toLowerCase().trim() === gymFilter.toLowerCase().trim();

      const matchesCity =
        cityFilter === 'All' ||
        (lead.gymCity && lead.gymCity.toLowerCase() === cityFilter.toLowerCase());

      const matchesDate = (() => {
        if (!fromDate && !tillDate) return true;

        const parseLeadDate = (dateStr?: string): number | null => {
          if (!dateStr) return null;
          const months: Record<string, number> = {
            jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
            jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
          };
          const parts = dateStr.trim().split(/\s+/);
          if (parts.length >= 3) {
            const day = parseInt(parts[0], 10);
            const monthKey = parts[1].toLowerCase().slice(0, 3);
            const year = parseInt(parts[2], 10);
            if (!isNaN(day) && months[monthKey] !== undefined && !isNaN(year)) {
              return new Date(year, months[monthKey], day, 12, 0, 0).getTime();
            }
          }
          const fallback = Date.parse(dateStr);
          return isNaN(fallback) ? null : fallback;
        };

        const parseInputDate = (str: string, endOfDay: boolean = false): number | null => {
          if (!str) return null;
          const parts = str.split('-');
          if (parts.length === 3) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            return new Date(
              year,
              month,
              day,
              endOfDay ? 23 : 0,
              endOfDay ? 59 : 0,
              endOfDay ? 59 : 0
            ).getTime();
          }
          return null;
        };

        const leadTime = parseLeadDate(lead.visitDate || lead.createdAt);
        if (!leadTime) return true;

        if (fromDate) {
          const fromTime = parseInputDate(fromDate, false);
          if (fromTime && leadTime < fromTime) return false;
        }

        if (tillDate) {
          const tillTime = parseInputDate(tillDate, true);
          if (tillTime && leadTime > tillTime) return false;
        }

        return true;
      })();

      return matchesSearch && matchesStatus && matchesProvider && matchesGym && matchesCity && matchesDate;
    });
  }, [leads, searchQuery, statusFilter, providerFilter, gymFilter, cityFilter, fromDate, tillDate]);

  // Working CSV Export Functionality
  const handleExportCSV = () => {
    if (filteredLeads.length === 0) {
      alert('No customer leads match the current filters to export.');
      return;
    }

    const headers = [
      'Customer Name',
      'Current Mobile Number',
      'Original Mobile Number (Before Edit)',
      'Phone Edited',
      'Customer Email',
      'Gym Name',
      'City',
      'Provider Name',
      'Visit Date',
      'Time Slot',
      'Status',
      'Source',
    ];

    const rows = filteredLeads.map((lead) => {
      const isEdited = !!(lead.editedPhone && lead.originalPhone && lead.originalPhone !== lead.editedPhone);
      return [
        lead.customerName,
        lead.editedPhone || lead.customerPhone,
        isEdited ? (lead.originalPhone || '') : '',
        isEdited ? 'Yes' : 'No',
        lead.customerEmail || '',
        lead.gymName,
        lead.gymCity || '',
        lead.providerName,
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
    const todayStr = new Date().toISOString().slice(0, 10);
    link.setAttribute('href', url);
    link.setAttribute('download', `customer_leads_${todayStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setFeedback(`Successfully exported ${filteredLeads.length} customer leads to CSV!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-5">
      {/* Back Button */}
      <div>
        <button
          onClick={() => {
            const fromGym = searchParams.get('fromGym');
            const fromP = searchParams.get('fromProvider');
            if (fromGym) {
              navigate(`/gyms/${fromGym}`);
            } else if (fromP) {
              navigate(`/providers/${fromP}`);
            } else {
              navigate(-1);
            }
          }}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs group"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
          <span>
            {searchParams.get('fromGym')
              ? 'Back to Gym Details'
              : searchParams.get('fromProvider')
              ? 'Back to Provider'
              : 'Back'}
          </span>
        </button>
      </div>

      {/* Title & Export Action */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Customer leads
          </h1>
          {gymFilter !== 'All' ? (
            <p className="text-xs text-slate-500 mt-0.5">
              Filtered for gym <strong className="text-[#00A389]">{gymFilter}</strong>
              {providerFilter !== 'All' && (
                <span> under partner provider <strong className="text-[#00A389]">{providerFilter}</strong></span>
              )}
            </p>
          ) : providerFilter !== 'All' ? (
            <p className="text-xs text-slate-500 mt-0.5">
              Filtered for partner provider <strong className="text-[#00A389]">{providerFilter}</strong>
            </p>
          ) : null}
        </div>

        <button
          onClick={handleExportCSV}
          title="Download customer leads as CSV file"
          className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
        >
          <Download className="h-3.5 w-3.5 text-slate-500" />
          <span>Export</span>
        </button>
      </div>

      {/* Active Filter Banner (Provider or Gym) */}
      {(providerFilter !== 'All' || gymFilter !== 'All') && (
        <div className="p-3.5 bg-teal-50/80 border border-teal-200/80 rounded-2xl flex flex-wrap items-center justify-between gap-2 animate-in fade-in">
          <div className="flex items-center space-x-2 text-xs text-teal-900 font-medium">
            <span className="h-2 w-2 rounded-full bg-[#00A389]" />
            {gymFilter !== 'All' ? (
              <span>
                Showing leads for gym: <strong className="font-bold text-[#008f77]">{gymFilter}</strong>
                {providerFilter !== 'All' && (
                  <span> (Provider: {providerFilter})</span>
                )}
              </span>
            ) : (
              <span>
                Showing leads for provider: <strong className="font-bold text-[#008f77]">{providerFilter}</strong>
              </span>
            )}
            <span className="text-teal-600 font-mono text-[11px]">
              ({filteredLeads.length} leads found)
            </span>
          </div>

          <div className="flex items-center space-x-2">
            {gymFilter !== 'All' && providerFilter !== 'All' && (
              <button
                onClick={() => setGymFilter('All')}
                className="px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-800 text-[11px] font-bold hover:bg-teal-50 cursor-pointer shadow-2xs transition-colors"
              >
                All gyms under {providerFilter}
              </button>
            )}
            <button
              onClick={() => {
                setProviderFilter('All');
                setGymFilter('All');
              }}
              className="px-2.5 py-1 rounded-lg bg-white border border-teal-200 text-teal-800 text-[11px] font-bold hover:bg-teal-50 cursor-pointer shadow-2xs transition-colors"
            >
              Reset to all leads
            </button>
          </div>
        </div>
      )}

      {feedback && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-semibold rounded-xl flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <Check className="h-4 w-4 text-emerald-600" />
            <span>{feedback}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-emerald-700 hover:text-emerald-900 font-bold ml-4 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* FILTER CARD */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
        {/* Row 1: FROM DATE, TILL DATE, CITY */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* FROM DATE */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              FROM DATE
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setActiveQuickRange('custom');
              }}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] transition-colors"
            />
          </div>

          {/* TILL DATE */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              TILL DATE
            </label>
            <input
              type="date"
              value={tillDate}
              onChange={(e) => {
                setTillDate(e.target.value);
                setActiveQuickRange('custom');
              }}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] transition-colors"
            />
          </div>

          {/* CITY */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              CITY
            </label>
            <div className="relative">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-3.5 pr-8 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer hover:border-slate-300"
              >
                <option value="All">All cities</option>
                {availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: PROVIDER, GYM, STATUS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* PROVIDER */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              PROVIDER
            </label>
            <div className="relative">
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-3.5 pr-8 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer hover:border-slate-300"
              >
                <option value="All">All providers</option>
                {availableProviders.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* GYM */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              GYM
            </label>
            <div className="relative">
              <select
                value={gymFilter}
                onChange={(e) => setGymFilter(e.target.value)}
                className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-3.5 pr-8 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer hover:border-slate-300"
              >
                <option value="All">
                  {providerFilter === 'All' ? 'All gyms' : `All gyms under ${providerFilter}`}
                </option>
                {availableGyms.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* STATUS */}
          <div>
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1.5">
              STATUS
            </label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full appearance-none bg-white border border-slate-200 rounded-xl px-3.5 pr-8 py-2 text-xs font-medium text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer hover:border-slate-300"
              >
                <option value="All">All</option>
                <option value="New">New</option>
                <option value="Contacted">Contacted</option>
                <option value="Closed">Closed</option>
                <option value="Viewed">Viewed</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 3: QUICK RANGE */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mr-1">
            QUICK RANGE
          </span>
          <button
            type="button"
            onClick={() => {
              setFromDate('2025-07-15');
              setTillDate('2025-07-15');
              setActiveQuickRange('today');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer border ${
              activeQuickRange === 'today'
                ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Today (15 Jul)
          </button>
          <button
            type="button"
            onClick={() => {
              setFromDate('2025-07-14');
              setTillDate('2025-07-14');
              setActiveQuickRange('yesterday');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer border ${
              activeQuickRange === 'yesterday'
                ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Yesterday (14 Jul)
          </button>
          <button
            type="button"
            onClick={() => {
              setFromDate('2025-07-08');
              setTillDate('2025-07-15');
              setActiveQuickRange('7days');
            }}
            className={`px-3 py-1 rounded-xl text-xs font-medium transition-colors cursor-pointer border ${
              activeQuickRange === '7days'
                ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            Last 7 days
          </button>
          <button
            type="button"
            onClick={() => {
              setFromDate('2025-07-01');
              setTillDate('2025-07-31');
              setActiveQuickRange('month');
            }}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              activeQuickRange === 'month'
                ? 'bg-[#0F172A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            This month (Jul 2025)
          </button>
        </div>

        {/* Row 4: Search input */}
        <div className="relative pt-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer, current or original mobile, gym or provider..."
            className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-[#00A389] transition-all"
          />
        </div>
      </div>

      {/* CUSTOMER LEADS TABLE */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[760px]">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-6">CUSTOMER</th>
                <th className="py-3.5 px-4">GYM</th>
                <th className="py-3.5 px-4">PROVIDER</th>
                <th className="py-3.5 px-4">VISIT DATE</th>
                <th className="py-3.5 px-4">TIME</th>
                <th className="py-3.5 px-4">STATUS</th>
                <th className="py-3.5 px-6 text-right">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <p className="font-bold text-slate-700">No customer leads found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Try adjusting the date range or clear some filters.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const s = String(lead.status).toUpperCase();
                  const isClosed = s === 'CLOSED';
                  const isContacted = s === 'CONTACTED';
                  const isNew = s === 'NEW';
                  const isViewed = s === 'VIEWED';

                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* Customer */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-900 text-sm">{lead.customerName}</div>
                        {lead.editedPhone &&
                        lead.editedPhone !== (lead.originalPhone || lead.customerPhone) ? (
                          <div className="mt-0.5">
                            <div className="flex items-center space-x-1.5 text-xs font-medium text-slate-600 font-mono">
                              <span>{lead.editedPhone}</span>
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 font-sans">
                                Edited
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                              Orig: {lead.originalPhone || lead.customerPhone}
                            </div>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 font-mono mt-0.5">
                            {lead.customerPhone}
                          </div>
                        )}
                      </td>

                      {/* Gym */}
                      <td className="py-4 px-4 font-bold text-slate-900 text-xs">
                        {lead.gymName}
                      </td>

                      {/* Provider */}
                      <td className="py-4 px-4 text-slate-700 text-xs">
                        {lead.providerName}
                      </td>

                      {/* Visit Date */}
                      <td className="py-4 px-4 text-slate-700 text-xs font-medium">
                        {lead.visitDate}
                      </td>

                      {/* Time */}
                      <td className="py-4 px-4 text-slate-700 text-xs font-medium">
                        {lead.time || '6:00 PM'}
                      </td>

                      {/* Status */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {isClosed && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Closed
                          </span>
                        )}
                        {isContacted && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white text-slate-700 border border-slate-200">
                            Contacted
                          </span>
                        )}
                        {isNew && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            New
                          </span>
                        )}
                        {isViewed && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            Viewed
                          </span>
                        )}
                        {!isClosed && !isContacted && !isNew && !isViewed && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                            {lead.status}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <button
                          onClick={() => setSelectedLead(lead)}
                          className="px-4 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl transition-colors cursor-pointer shadow-2xs"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* LEAD DETAILS MODAL */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Lead Details
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">ID: {selectedLead.id}</p>
              </div>
              <button
                onClick={() => setSelectedLead(null)}
                className="h-8 w-8 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block font-medium">Customer</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                    {selectedLead.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Contact</span>
                  {selectedLead.editedPhone &&
                  selectedLead.editedPhone !== (selectedLead.originalPhone || selectedLead.customerPhone) ? (
                    <div className="space-y-0.5 mt-0.5">
                      <div className="flex items-center space-x-1.5 font-bold text-slate-900 font-mono">
                        <span>{selectedLead.editedPhone}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 font-sans">
                          Edited
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Original: {selectedLead.originalPhone || selectedLead.customerPhone}
                      </div>
                    </div>
                  ) : (
                    <span className="font-bold text-slate-800 font-mono mt-0.5 block">
                      {selectedLead.customerPhone}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block font-medium">Gym Interested</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{selectedLead.gymName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Provider</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{selectedLead.providerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Visit Date</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{selectedLead.visitDate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Time Slot</span>
                  <span className="font-bold text-slate-800 mt-0.5 block">{selectedLead.time || '6:00 PM'}</span>
                </div>
              </div>
            </div>

            {/* Action buttons to update status */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Update Lead:</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Viewed')}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  Mark Viewed
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Contacted')}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 transition-colors cursor-pointer"
                >
                  Mark Contacted
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Closed')}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#00A389] text-white hover:bg-[#008f77] shadow-xs transition-colors cursor-pointer"
                >
                  Mark Closed
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
