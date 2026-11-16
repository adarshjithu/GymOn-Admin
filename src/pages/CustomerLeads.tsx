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
import type { LeadItem } from '../types';
import { adminApi } from '../api/adminApi';

export default function CustomerLeads() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialGymParam = searchParams.get('gym') || 'All';
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [selectedLead, setSelectedLead] = useState<LeadItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [tillDate, setTillDate] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [providerFilter, setProviderFilter] = useState('All');
  const [gymFilter, setGymFilter] = useState(initialGymParam);
  const [statusFilter, setStatusFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const fetchLeads = async () => {
    try {
      const res = await adminApi.getLeads();
      const list = Array.isArray(res?.leads) ? res.leads : Array.isArray(res) ? res : [];
      setLeads(list);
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
    ['Sarah Connor', 'Alex Morgan', 'ISMAIL', 'ABC Fitness', 'Power Club'].forEach((p) => set.add(p));
    return Array.from(set);
  }, [leads]);

  const availableGyms = useMemo(() => {
    const set = new Set<string>();
    leads.forEach((l) => {
      if (l.gymName) set.add(l.gymName);
    });
    ['Urban Edge Gym & CrossFit', 'Spartan Hardcore Fitness', 'Apex Performance Gym', 'Iron Fitness', 'Power Fitness', 'Gold Gym', 'Muscle Factory'].forEach((g) => set.add(g));
    return Array.from(set);
  }, [leads]);

  // Filter leads by search, date, city, provider, gym, status
  const filteredLeads = (leads || []).filter((lead) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      q === '' ||
      lead.customerName.toLowerCase().includes(q) ||
      lead.customerPhone.includes(q) ||
      (lead.originalPhone && lead.originalPhone.includes(q)) ||
      lead.gymName.toLowerCase().includes(q) ||
      lead.providerName.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'All' || lead.status.toLowerCase() === statusFilter.toLowerCase();

    const matchesProvider =
      providerFilter === 'All' || lead.providerName === providerFilter;

    const matchesGym = gymFilter === 'All' || lead.gymName === gymFilter;

    const matchesCity =
      cityFilter === 'All' ||
      (lead.gymCity && lead.gymCity.toLowerCase() === cityFilter.toLowerCase());

    const matchesDate = (() => {
      if (!fromDate && !tillDate) return true;

      // Parse lead visit date or fallback to createdAt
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
          onClick={() => navigate(-1)}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 hover:bg-slate-50 text-xs font-bold text-slate-700 hover:text-[#00A389] transition-all cursor-pointer shadow-2xs group"
        >
          <ArrowLeft className="h-4 w-4 text-slate-400 group-hover:text-[#00A389] transition-colors" />
          <span>Back</span>
        </button>
      </div>

      {/* Top Title & Spec Tag */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            SA-006 Customer Leads
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Customer Leads
          </h1>
        </div>
      </div>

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

      {/* TOP FILTERS ROW (SA-006) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 items-end">
          {/* 1. From Date */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">
                From Date
              </label>
              {fromDate && (
                <button
                  type="button"
                  onClick={() => setFromDate('')}
                  className="text-[9px] text-[#00A389] hover:underline font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="From Date"
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  fromDate
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold shadow-2xs'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              />
            </div>
          </div>

          {/* 2. Till Date */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase">
                Till Date
              </label>
              {tillDate && (
                <button
                  type="button"
                  onClick={() => setTillDate('')}
                  className="text-[9px] text-[#00A389] hover:underline font-bold cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="relative">
              <input
                type="date"
                value={tillDate}
                onChange={(e) => setTillDate(e.target.value)}
                aria-label="Till Date"
                className={`w-full rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  tillDate
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold shadow-2xs'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              />
            </div>
          </div>

          {/* 3. City */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">City</label>
            <div className="relative">
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className={`w-full appearance-none rounded-lg px-2.5 pr-7 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  cityFilter !== 'All'
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              >
                <option value="All">All Cities</option>
                {availableCities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 4. Provider */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Provider</label>
            <div className="relative">
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                className={`w-full appearance-none rounded-lg px-2.5 pr-7 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  providerFilter !== 'All'
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              >
                <option value="All">All Providers</option>
                {availableProviders.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 5. Gym */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Gym</label>
            <div className="relative">
              <select
                value={gymFilter}
                onChange={(e) => setGymFilter(e.target.value)}
                className={`w-full appearance-none rounded-lg px-2.5 pr-7 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  gymFilter !== 'All'
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              >
                <option value="All">All Gyms</option>
                {availableGyms.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 6. Status */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Status</label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className={`w-full appearance-none rounded-lg px-2.5 pr-7 py-1.5 text-xs font-semibold focus:outline-none cursor-pointer border transition-colors ${
                  statusFilter !== 'All'
                    ? 'bg-teal-50 border-teal-300 text-[#00A389] font-bold'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-slate-300 focus:border-[#00A389]'
                }`}
              >
                <option value="All">All</option>
                <option value="New">New</option>
                <option value="Viewed">Viewed</option>
                <option value="Contacted">Contacted</option>
                <option value="Closed">Closed</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 7. Working Export Button */}
          <div>
            <button
              onClick={handleExportCSV}
              title="Download customer leads as CSV file"
              className="w-full h-[33px] px-3 rounded-lg border border-slate-300 bg-white hover:bg-[#00A389] text-slate-700 hover:text-white hover:border-[#00A389] text-xs font-bold flex items-center justify-center space-x-1.5 cursor-pointer shadow-xs transition-all active:scale-98"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Quick Date Presets Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 flex items-center space-x-1">
              <Calendar className="w-3 h-3 text-slate-400" />
              <span>Quick Range:</span>
            </span>
            <button
              type="button"
              onClick={() => { setFromDate('2025-07-15'); setTillDate('2025-07-15'); }}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
            >
              Today (15 Jul)
            </button>
            <button
              type="button"
              onClick={() => { setFromDate('2025-07-14'); setTillDate('2025-07-14'); }}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
            >
              Yesterday (14 Jul)
            </button>
            <button
              type="button"
              onClick={() => { setFromDate('2025-07-08'); setTillDate('2025-07-15'); }}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
            >
              Last 7 Days
            </button>
            <button
              type="button"
              onClick={() => { setFromDate('2025-07-01'); setTillDate('2025-07-31'); }}
              className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
            >
              This Month (Jul 2025)
            </button>
            {(fromDate || tillDate) && (
              <button
                type="button"
                onClick={() => { setFromDate(''); setTillDate(''); }}
                className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer transition-colors ml-1"
              >
                Clear Dates
              </button>
            )}
          </div>

          {(fromDate || tillDate) && (
            <span className="text-[10px] font-bold text-[#00A389] bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
              Active Range: {fromDate || 'Start'} → {tillDate || 'End'}
            </span>
          )}
        </div>

        {/* Search Input Row */}
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search customer, current or original mobile, gym or provider..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* CUSTOMER LEADS TABLE */}
      <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="py-3.5 px-6">Customer</th>
                <th className="py-3.5 px-4">Gym</th>
                <th className="py-3.5 px-4">Provider</th>
                <th className="py-3.5 px-4">Visit Date</th>
                <th className="py-3.5 px-4">Time</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium">
              {filteredLeads.map((lead) => {
                const s = String(lead.status).toUpperCase();
                const normStatus =
                  s === 'NEW'
                    ? 'New'
                    : s === 'VIEWED'
                    ? 'Viewed'
                    : s === 'CONTACTED'
                    ? 'Contacted'
                    : lead.status;

                return (
                  <tr key={lead.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Customer */}
                    <td className="py-3.5 px-6">
                      <div className="font-bold text-slate-900">{lead.customerName}</div>
                      {lead.editedPhone && lead.editedPhone !== (lead.originalPhone || lead.customerPhone) ? (
                        <div className="text-[11px] space-y-0.5 mt-0.5">
                          <div className="flex items-center space-x-1 font-bold text-slate-900">
                            <span>{lead.editedPhone}</span>
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Edited
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Orig: {lead.originalPhone || lead.customerPhone}
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-slate-400">{lead.customerPhone}</div>
                      )}
                    </td>

                    {/* Gym */}
                    <td className="py-3.5 px-4 font-bold text-slate-800">{lead.gymName}</td>

                    {/* Provider */}
                    <td className="py-3.5 px-4 text-slate-600">{lead.providerName}</td>

                    {/* Visit Date */}
                    <td className="py-3.5 px-4 text-slate-600">{lead.visitDate}</td>

                    {/* Time */}
                    <td className="py-3.5 px-4 text-slate-600 font-semibold">{lead.time}</td>

                    {/* Status badge */}
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          normStatus === 'New'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : normStatus === 'Viewed'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}
                      >
                        {normStatus}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-6 text-right">
                      <button
                        onClick={() => setSelectedLead(lead)}
                        className="px-2.5 py-1 text-[11px] font-bold text-[#00A389] border border-[#00A389] rounded-lg hover:bg-[#00A389] hover:text-white transition-colors cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer & Pagination (SA-006) */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            Showing 1 to {filteredLeads.length} of 42 leads
          </div>
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              className="h-7 w-7 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-xs cursor-pointer"
            >
              ‹
            </button>
            {[1, 2, 3, 4, 5].map((page) => (
              <button
                key={page}
                onClick={() => setCurrentPage(page)}
                className={`h-7 w-7 rounded-lg font-bold text-xs flex items-center justify-center transition-colors cursor-pointer ${
                  currentPage === page
                    ? 'bg-[#00A389] text-white shadow-xs'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {page}
              </button>
            ))}
            <button
              onClick={() => setCurrentPage(Math.min(5, currentPage + 1))}
              className="h-7 w-7 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center font-bold text-xs cursor-pointer"
            >
              ›
            </button>
          </div>
        </div>
      </div>

      {/* LEAD DETAILS MODAL */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Lead Details
                </h3>
                <p className="text-xs text-slate-400">ID: {selectedLead.id}</p>
              </div>
              <button
                onClick={() => setSelectedLead(null)}
                className="h-8 w-8 rounded-lg bg-slate-100 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block font-medium">Customer</span>
                  <span className="font-bold text-slate-800 text-sm">
                    {selectedLead.customerName}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Contact</span>
                  {selectedLead.editedPhone && selectedLead.editedPhone !== (selectedLead.originalPhone || selectedLead.customerPhone) ? (
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-1.5 font-bold text-slate-900">
                        <span>{selectedLead.editedPhone}</span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Edited
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Original: {selectedLead.originalPhone || selectedLead.customerPhone}
                      </div>
                    </div>
                  ) : (
                    <span className="font-bold text-slate-800">{selectedLead.customerPhone}</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-slate-400 block font-medium">Gym Interested</span>
                  <span className="font-bold text-slate-800">{selectedLead.gymName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Provider</span>
                  <span className="font-bold text-slate-800">{selectedLead.providerName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Visit Date</span>
                  <span className="font-bold text-slate-800">{selectedLead.visitDate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Time Slot</span>
                  <span className="font-bold text-slate-800">{selectedLead.time}</span>
                </div>
              </div>
            </div>

            {/* Action buttons to update status */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Update Lead:</span>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Viewed')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                >
                  Mark Viewed
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Contacted')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 cursor-pointer"
                >
                  Mark Contacted
                </button>
                <button
                  onClick={() => handleUpdateStatus(selectedLead.id, 'Closed')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00A389] text-white hover:bg-[#008f77] cursor-pointer"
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
