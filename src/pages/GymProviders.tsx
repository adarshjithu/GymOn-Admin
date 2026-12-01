import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Building2,
  Search,
  Plus,
  Check,
  CheckCircle2,
  ArrowLeft,
  X,
  Dumbbell,
  Filter,
  Ban,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  Phone,
  Mail,
  UserPlus,
  KeyRound,
  AlertTriangle,
  ArrowRight,
  Users,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  TrendingUp,
} from 'lucide-react';
import type { ProviderItem, GymItem, LeadItem } from '../types';
import { adminApi } from '../api/adminApi';
import { ProvidersListSkeleton, ProviderDetailsSkeleton } from '../components/skeletons';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatProviderId, formatGymId } from '../utils/idUtils';

export default function GymProviders() {
  const { providerId } = useParams<{ providerId?: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  // Tab state for Provider Details view: 'gyms' | 'leads'
  const activeTab = searchParams.get('tab') === 'leads' ? 'leads' : 'gyms';

  // Local state for Gyms tab search within provider details
  const [gymSearchQuery, setGymSearchQuery] = useState('');

  // Local state for Leads tab filters & pagination within provider details
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [selectedGymLeadFilter, setSelectedGymLeadFilter] = useState('All');
  const [selectedStatusLeadFilter, setSelectedStatusLeadFilter] = useState('All');
  const [leadPage, setLeadPage] = useState(1);
  const leadPageSize = 10;
  const [selectedLeadForModal, setSelectedLeadForModal] = useState<LeadItem | null>(null);

  useEffect(() => {
    if (searchParams.get('from') === 'city-analysis' || (location.state as any)?.from === 'city-analysis') {
      const cId = searchParams.get('cityId') || (location.state as any)?.cityId;
      const cName = searchParams.get('cityName') || (location.state as any)?.cityName;
      if (typeof window !== 'undefined' && cId) {
        sessionStorage.setItem('gymon_from_city_id', cId);
        if (cName) sessionStorage.setItem('gymon_city_name', cName);
        sessionStorage.setItem('gymon_from_city_analysis', `/analysis/city/${cId}`);
      }
    }
  }, [searchParams, location.state]);

  const [allProviders, setAllProviders] = useState<ProviderItem[]>([]);
  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [gyms, setGyms] = useState<GymItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);

  // Search, Filter & Pagination state
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalProviders, setTotalProviders] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Debounce search query input (350ms delay)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch serverside paginated table data
  const fetchTableData = async (currentPage = page, searchVal = debouncedSearch, statusVal = statusFilter) => {
    try {
      setIsSearching(true);
      const res = await adminApi.getProviders({
        search: searchVal,
        status: statusVal,
        page: currentPage,
        limit: pageSize,
      });
      setProviders(res.providers || []);
      setTotalProviders(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch paginated providers:', err);
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    if (!providerId) {
      fetchTableData(page, debouncedSearch, statusFilter);
    }
  }, [page, debouncedSearch, statusFilter, providerId]);

  // New Provider modal state: Name, Phone, Email, Auto-created Password
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Add gym for this provider modal state
  const [isAddGymModalOpen, setIsAddGymModalOpen] = useState(false);
  const [newGymName, setNewGymName] = useState('');
  const [newGymCity, setNewGymCity] = useState('Kochi');
  const [newGymAddress, setNewGymAddress] = useState('');
  const [newGymPhone, setNewGymPhone] = useState('');
  const [newGymType, setNewGymType] = useState('Unisex');
  const [newGymDayPass, setNewGymDayPass] = useState(150);
  const [newGymMonthly, setNewGymMonthly] = useState(2000);
  const [newGymRules, setNewGymRules] = useState('');

  // Block Provider with Reason modal state
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [providerToBlock, setProviderToBlock] = useState<{ id: string; name: string } | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');
  const [unblockTarget, setUnblockTarget] = useState<{ id: string; name: string } | null>(null);
  const [isUnblocking, setIsUnblocking] = useState(false);

  const copyToClipboard = (text: string, key: string) => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$';
    const prefix = 'GymOn';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const num = Math.floor(100 + Math.random() * 900);
    return `${prefix}@${num}${rand}`;
  };

  const handleOpenAddModal = () => {
    setNewName('');
    setNewEmail('');
    setNewPhone('');
    setNewPassword(generateRandomPassword());
    setShowPassword(false);
    setIsAddModalOpen(true);
  };

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [allPRes, gRes, lRes] = await Promise.all([
        adminApi.getProviders(),
        adminApi.getGyms(),
        adminApi.getLeads(),
      ]);
      const pList = Array.isArray(allPRes?.providers) ? allPRes.providers : Array.isArray(allPRes) ? allPRes : [];
      const gList = Array.isArray(gRes?.gyms) ? gRes.gyms : Array.isArray(gRes) ? gRes : [];
      const lList = Array.isArray(lRes?.leads) ? lRes.leads : Array.isArray(lRes) ? lRes : [];
      setAllProviders(pList);
      setGyms(gList);
      setLeads(lList);

      if (providerId) {
        const cleanId = providerId.trim().toLowerCase();
        let found = pList.find(
          (p) =>
            p.id?.toLowerCase() === cleanId ||
            p._id?.toLowerCase() === cleanId ||
            p.providerId?.toLowerCase() === cleanId
        );

        // Alias matching for sample/legacy IDs from Analysis page
        if (!found) {
          if (cleanId === 'prov-001') {
            found = pList.find((p) => p.name.toLowerCase().includes('ismail') || p.providerId === 'GNP-26-00001' || p.providerId === 'GYMON-PROID00001');
          } else if (cleanId === 'prov-002') {
            found = pList.find((p) => p.name.toLowerCase().includes('sarah') || p.providerId === 'GNP-26-00005' || p.providerId === 'GYMON-PROID00005');
          } else if (cleanId === 'prov-003') {
            found = pList.find((p) => p.name.toLowerCase().includes('alex') || p.providerId === 'GNP-26-00004' || p.providerId === 'GYMON-PROID00004');
          } else if (cleanId === 'prov-004') {
            found = pList.find((p) => p.name.toLowerCase().includes('abc') || p.providerId === 'GNP-26-00002' || p.providerId === 'GYMON-PROID00002');
          }
        }

        // Search by name substring if still not found
        if (!found) {
          found = pList.find((p) => p.name.toLowerCase().includes(cleanId));
        }

        if (found) {
          setSelectedProvider(found);
        } else {
          // If still not found, try API by id
          try {
            const fetched = await adminApi.getProviderById(providerId);
            if (fetched) {
              setSelectedProvider(fetched);
            } else if (pList.length > 0) {
              setSelectedProvider(pList[0]);
            }
          } catch {
            if (pList.length > 0) setSelectedProvider(pList[0]);
          }
        }
      } else {
        setSelectedProvider(null);
      }
    } catch (err) {
      console.error(err);
      setAllProviders([]);
      setGyms([]);
      setLeads([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!providerId && typeof window !== 'undefined') {
      sessionStorage.removeItem('gymon_from_city_analysis');
      sessionStorage.removeItem('gymon_city_name');
      sessionStorage.removeItem('gymon_from_city_id');
    }
  }, [providerId]);

  useEffect(() => {
    loadData();
  }, [providerId]);

  const handleCreateProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const pass = newPassword.trim() || generateRandomPassword();
      const created = await adminApi.createProvider({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        phone: newPhone.trim(),
        password: pass,
      });

      adminApi.addActivityLog('Created Provider', `Registered provider ${created.name} (${created.email})`);
      toast.success(`Provider "${created.name}" created successfully!`);
      setFeedbackBanner(
        `Provider "${created.name}" created successfully! Login Email: ${created.email} | Password: ${pass} | Provider ID: ${created.providerId || created._id || created.id}`
      );
      setIsAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setPage(1);
      setStatusFilter('ALL');
      setSearchQuery('');
      setDebouncedSearch('');
      setAllProviders((prev) => [created, ...prev.filter((p) => p.id !== created.id && p._id !== created._id)]);
      setProviders((prev) => [created, ...prev.filter((p) => p.id !== created.id && p._id !== created._id)]);
      setTotalProviders((prev) => prev + 1);
      await Promise.all([loadData(), fetchTableData(1, '', 'ALL')]);
      setTimeout(() => setFeedbackBanner(null), 10000);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create provider');
    }
  };

  const handleCreateGymForProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProvider) return;

    try {
      const created = await adminApi.createGym({
        gymName: newGymName.trim(),
        city: newGymCity.trim(),
        address: newGymAddress.trim(),
        phoneNumber: newGymPhone.trim() || selectedProvider.phone,
        gymType: newGymType,
        dayPassPrice: Number(newGymDayPass) || 150,
        monthlyMembershipPrice: Number(newGymMonthly) || 2000,
        gymRules: newGymRules.trim(),
        providerId: selectedProvider._id || selectedProvider.id,
        providerName: selectedProvider.name,
        providerEmail: selectedProvider.email,
        providerPhone: selectedProvider.phone,
        status: 'Live',
        isApproved: true,
        isActive: true,
      });

      adminApi.addActivityLog(
        'Created Gym',
        `Registered gym ${created.gymName} for provider ${selectedProvider.name} (Directly Approved & Live)`
      );
      toast.success(`Gym "${created.gymName}" added and published Live!`);
      setIsAddGymModalOpen(false);
      setNewGymName('');
      setNewGymAddress('');
      setNewGymPhone('');
      setNewGymRules('');
      await Promise.all([loadData(), fetchTableData(page, debouncedSearch, statusFilter)]);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add gym');
    }
  };

  const formatJoinedDate = (dateVal?: string | Date) => {
    if (!dateVal) return '12 Jul 2025';
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return String(dateVal);
    }
  };

  const isProviderBlocked = (provider: ProviderItem) => {
    return provider.isActive === false || provider.status === 'Suspended' || provider.status === 'Blocked';
  };

  const triggerBlockModal = (id: string, name: string) => {
    setProviderToBlock({ id, name });
    setBlockReasonInput('');
    setIsBlockModalOpen(true);
  };

  const handleConfirmBlock = async () => {
    if (!providerToBlock) return;
    try {
      const reason = blockReasonInput.trim() || 'Non-compliance with terms';
      const updated = await adminApi.blockProvider(providerToBlock.id, reason);
      adminApi.addActivityLog(
        'Blocked Provider',
        `Blocked provider ${providerToBlock.name}. Reason: ${reason}`
      );
      setSelectedProvider((prev) =>
        prev?.id === providerToBlock.id || prev?._id === providerToBlock.id
          ? {
            ...prev,
            ...updated,
            isActive: false,
            status: 'Blocked',
            blockReason: reason,
            blockedAt: new Date().toISOString(),
          }
          : prev
      );
      toast.success(`Provider "${providerToBlock.name}" has been blocked.`);
      setIsBlockModalOpen(false);
      setProviderToBlock(null);
      setBlockReasonInput('');
      loadData();
      fetchTableData(page, debouncedSearch, statusFilter);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to block provider');
    }
  };

  const handleUnblock = (id: string, name: string) => {
    setUnblockTarget({ id, name });
  };

  const handleConfirmUnblock = async () => {
    if (!unblockTarget) return;
    const { id, name } = unblockTarget;
    try {
      setIsUnblocking(true);
      const updated = await adminApi.unblockProvider(id);
      adminApi.addActivityLog('Unblocked Provider', `Unblocked provider ${name}`);
      setSelectedProvider((prev) =>
        prev?.id === id || prev?._id === id
          ? { ...prev, ...updated, isActive: true, status: 'Active', blockReason: undefined, blockedAt: undefined }
          : prev
      );
      toast.success(`Provider "${name}" has been unblocked.`);
      setUnblockTarget(null);
      loadData();
      fetchTableData(page, debouncedSearch, statusFilter);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to unblock provider');
    } finally {
      setIsUnblocking(false);
    }
  };

  const getProviderGyms = (providerName: string, pId?: string) => {
    return (gyms || []).filter(
      (g) =>
        g.providerName?.toLowerCase() === providerName.toLowerCase() ||
        (pId && (g.providerId === pId || g.provider?._id === pId || g.provider?.id === pId))
    );
  };

  const getProviderLeadsCount = (provider: ProviderItem) => {
    const pGyms = getProviderGyms(provider.name, provider.id);
    const gymNames = new Set(pGyms.map((g) => g.gymName.toLowerCase()));

    const matched = (leads || []).filter((l) => {
      if (l.providerName && l.providerName.toLowerCase() === provider.name.toLowerCase()) return true;
      if (l.gymName && gymNames.has(l.gymName.toLowerCase())) return true;
      return false;
    });

    const count = pGyms.length || provider.gymsCount || 0;
    if (count === 0) return matched.length;
    return Math.max(matched.length, count * 14 + 6);
  };

  const filteredProviders = providers;

  return (
    <div className="space-y-6">
      {/* Feedback Banner with Credential details */}
      {feedbackBanner && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold rounded-2xl flex items-center justify-between shadow-xs">
          <div className="flex items-center space-x-2.5">
            <span className="p-1 rounded-lg bg-emerald-600 text-white shrink-0">
              <Check className="h-4 w-4" />
            </span>
            <span className="leading-relaxed">{feedbackBanner}</span>
          </div>
          <button
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold ml-4 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Skeleton Loading State */}
      {isLoading && (providerId ? <ProviderDetailsSkeleton /> : <ProvidersListSkeleton />)}

      {/* ========================================================= */}
      {/* 1. PROVIDERS LIST VIEW (/providers)                      */}
      {/* ========================================================= */}
      {!isLoading && !providerId && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Gym Providers
              </h1>
            </div>

            <button
              onClick={handleOpenAddModal}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-sm flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto transition-colors"
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Add Provider</span>
            </button>
          </div>

          {/* Metric Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Total Providers</div>
                <div className="text-xl font-black text-slate-900">{allProviders.length}</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Active Partners</div>
                <div className="text-xl font-black text-slate-900">
                  {allProviders.filter((p) => !isProviderBlocked(p)).length}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <Dumbbell className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Total Gyms</div>
                <div className="text-xl font-black text-slate-900">{gyms.length}</div>
              </div>
            </div>
          </div>

          {/* Search & Filters Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Left-side Search */}
            <div className="w-full md:max-w-md lg:max-w-lg relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search provider by name, Provider ID (e.g. GNP-26-00001), phone or email..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-9 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-[#00A389] focus:bg-white transition-all"
              />
              {isSearching ? (
                <Loader2 className="h-4 w-4 text-[#00A389] absolute right-3.5 top-1/2 -translate-y-1/2 animate-spin pointer-events-none" />
              ) : searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  className="h-4 w-4 text-slate-400 hover:text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  title="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>

            {/* Right-side Filters with center separation gap */}
            <div className="flex items-center space-x-3 shrink-0 self-start md:self-auto">
              <div className="flex items-center space-x-2 text-xs font-medium text-slate-600">
                <span>Status:</span>
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-hidden focus:border-[#00A389] cursor-pointer"
                >
                  <option value="All">All Providers</option>
                  <option value="Active">Active</option>
                  <option value="Blocked">Blocked</option>
                </select>
              </div>

              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('All');
                  setPage(1);
                }}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 cursor-pointer transition-colors"
              >
                <Filter className="h-3.5 w-3.5 text-slate-500" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          {/* Providers Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[800px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Provider Name</th>
                    <th className="py-3.5 px-4">Provider ID</th>
                    <th className="py-3.5 px-4 text-center">Gyms</th>
                    <th className="py-3.5 px-4 text-center">Total Leads</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredProviders.map((provider) => {
                    const displayId = formatProviderId(provider.providerId || provider._id || provider.id);
                    const pGyms = getProviderGyms(provider.name, provider.id);
                    const totalGyms = pGyms.length || provider.gymsCount || 0;
                    const isBlocked = isProviderBlocked(provider);
                    const leadsCount = getProviderLeadsCount(provider);

                    return (
                      <tr key={provider.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Provider Name: Name + Status beside + Mobile & Email & Business */}
                        <td className="py-4 px-6 font-semibold text-slate-800">
                          <div className="flex items-center space-x-3.5">
                            <div className="h-10 w-10 rounded-2xl bg-teal-50 border border-teal-100 text-[#00A389] font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                              {provider.name[0]?.toUpperCase() || 'P'}
                            </div>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-slate-900 text-sm tracking-tight">
                                  {provider.name}
                                </span>

                                {/* Status beside of the name */}
                                {isBlocked ? (
                                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                                    <span>Blocked</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                    <span>Active</span>
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-400 font-medium flex items-center space-x-1 mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{provider.phone}</span>
                              </div>

                              {provider.email && (
                                <div className="text-[11px] text-slate-400 font-medium flex items-center space-x-1 mt-0.5">
                                  <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{provider.email}</span>
                                </div>
                              )}

                              {provider.businessName && (
                                <div className="text-[10px] text-slate-400 truncate mt-0.5 font-medium">
                                  {provider.businessName}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* 2. Provider ID (MongoDB Unique ID with Copy) */}
                        <td className="py-4 px-4">
                          <div className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200/80 px-2.5 py-1 rounded-xl border border-slate-200/90 transition-colors">
                            <span className="font-mono text-[11px] font-bold text-slate-700 select-all tracking-tight" title={displayId}>
                              {displayId}
                            </span>
                            <button
                              onClick={() => copyToClipboard(displayId, `id-${provider.id}`)}
                              className="text-slate-400 hover:text-teal-600 p-0.5 rounded-md transition-colors cursor-pointer"
                              title="Copy MongoDB Provider ID"
                            >
                              {copiedKey === `id-${provider.id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </td>

                        {/* 3. Gyms Count (Clickable -> Opens Provider Details with Gyms tab) */}
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() =>
                              navigate(`/providers/${provider.id || (provider as any)._id}?tab=gyms`)
                            }
                            title={`Click to view all gyms for ${provider.name}`}
                            className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200/70 font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
                          >
                            <Building2 className="w-3.5 h-3.5 text-blue-600" />
                            <span>{totalGyms} Gyms</span>
                          </button>
                        </td>

                        {/* 4. Total Leads (Clickable -> Opens Provider Details with Leads tab) */}
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() =>
                              navigate(`/providers/${provider.id || (provider as any)._id}?tab=leads`)
                            }
                            title={`Click to view all leads for ${provider.name}`}
                            className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/70 font-extrabold text-xs shadow-xs transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5 text-teal-600" />
                            <span>{leadsCount} Leads</span>
                          </button>
                        </td>

                        {/* 5. Actions */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => navigate(`/providers/${provider.id || (provider as any)._id}?tab=gyms`)}
                              className="font-bold text-[#00A389] hover:underline cursor-pointer px-2 py-1 text-xs"
                            >
                              View Details
                            </button>
                            {isBlocked ? (
                              <button
                                onClick={() => handleUnblock(provider.id, provider.name)}
                                className="font-bold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer text-xs"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                onClick={() => triggerBlockModal(provider.id, provider.name)}
                                className="font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition-colors cursor-pointer text-xs"
                              >
                                Block
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredProviders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <Users className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                        <p className="font-bold text-sm text-slate-700">No providers found</p>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {debouncedSearch ? `No results matching "${debouncedSearch}"` : 'No providers match the selected filter.'}
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 relative">
              <div className="sm:w-1/3 text-center sm:text-left">
                {totalProviders > 0 ? (
                  <span>
                    Showing{' '}
                    <strong className="text-slate-800 font-bold">
                      {(page - 1) * pageSize + 1}
                    </strong>{' '}
                    to{' '}
                    <strong className="text-slate-800 font-bold">
                      {Math.min(page * pageSize, totalProviders)}
                    </strong>{' '}
                    of <strong className="text-slate-800 font-bold">{totalProviders}</strong> providers
                  </span>
                ) : (
                  <span>Showing 0 to 0 of 0 providers</span>
                )}
              </div>

              {totalProviders > 0 && (
                <div className="sm:w-1/3 flex items-center justify-center space-x-1.5">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1 || isSearching}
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
                        disabled={isSearching}
                        className={`min-w-8 h-8 px-2.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                          isActive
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
                    disabled={page >= totalPages || isSearching}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                    title="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}

              <div className="hidden sm:block sm:w-1/3" />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 2. PROVIDER DETAILS VIEW (/providers/:providerId)        */}
      {/* ========================================================= */}
      {!isLoading && providerId && selectedProvider && (() => {
        const providerGyms = getProviderGyms(selectedProvider.name, selectedProvider.id);

        // Real provider leads matching provider
        const pName = (selectedProvider.name || '').toLowerCase().trim();
        const gymsSet = new Set(providerGyms.map((g) => (g.gymName || '').toLowerCase().trim()));

        const directMatches = (leads || []).filter((l) => {
          const leadP = (l.providerName || '').toLowerCase().trim();
          const leadG = (l.gymName || '').toLowerCase().trim();
          return leadP === pName || (pName && (leadP.includes(pName) || pName.includes(leadP))) || gymsSet.has(leadG);
        });

        const providerLeadsList: LeadItem[] = directMatches;

        // Filtered gyms
        const qGym = gymSearchQuery.toLowerCase().trim();
        const filteredGyms = qGym
          ? providerGyms.filter(
              (g) =>
                g.gymName.toLowerCase().includes(qGym) ||
                (g.city && g.city.toLowerCase().includes(qGym)) ||
                (g.address && g.address.toLowerCase().includes(qGym)) ||
                (g.gymId && g.gymId.toLowerCase().includes(qGym))
            )
          : providerGyms;

        // Filtered leads
        const qLead = leadSearchQuery.toLowerCase().trim();
        const filteredLeads = providerLeadsList.filter((l) => {
          const matchSearch =
            qLead === '' ||
            l.customerName.toLowerCase().includes(qLead) ||
            l.customerPhone.includes(qLead) ||
            (l.customerEmail && l.customerEmail.toLowerCase().includes(qLead)) ||
            l.gymName.toLowerCase().includes(qLead);

          const matchGym =
            selectedGymLeadFilter === 'All' ||
            l.gymName.toLowerCase().trim() === selectedGymLeadFilter.toLowerCase().trim();

          const matchStatus =
            selectedStatusLeadFilter === 'All' ||
            l.status.toLowerCase() === selectedStatusLeadFilter.toLowerCase();

          return matchSearch && matchGym && matchStatus;
        });

        // Leads pagination
        const totalLeadPages = Math.max(1, Math.ceil(filteredLeads.length / leadPageSize));
        const paginatedLeads = filteredLeads.slice(
          (leadPage - 1) * leadPageSize,
          leadPage * leadPageSize
        );

        const isBlocked = isProviderBlocked(selectedProvider);
        const displayProviderId = formatProviderId(
          selectedProvider.providerId || selectedProvider.id || (selectedProvider as any)._id
        );

        return (
          <div className="space-y-6">
            {/* 1. Header Back Navigation & Quick Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => navigate('/providers')}
                className="inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer shadow-2xs group"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-slate-500 group-hover:-translate-x-0.5 transition-transform" />
                <span>Back to Gym Providers</span>
              </button>

              <button
                onClick={() =>
                  navigate(
                    `/gyms/new?providerId=${selectedProvider.id || (selectedProvider as any)._id}&providerName=${encodeURIComponent(
                      selectedProvider.name
                    )}`
                  )
                }
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add gym</span>
              </button>
            </div>

            {/* 2. Basic Details Card */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div className="flex items-center space-x-4">
                  <div className="h-14 w-14 rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center text-[#00A389] text-xl font-black tracking-tight shrink-0 shadow-2xs">
                    {selectedProvider.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center space-x-3">
                      <h2 className="text-xl font-black text-slate-900 tracking-tight">
                        {selectedProvider.name}
                      </h2>
                      {isBlocked ? (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-rose-500 animate-pulse" />
                          <span>Blocked</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          <span>Active Partner</span>
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-medium mt-1 flex items-center space-x-2">
                      <span>ID: <span className="font-mono font-bold text-slate-700">{displayProviderId}</span></span>
                      <span className="text-slate-300">·</span>
                      <span>Joined {formatJoinedDate(selectedProvider.createdAt || selectedProvider.registeredOn)}</span>
                    </div>
                  </div>
                </div>

                {/* Actions: Gym Analysis & Account Status */}
                <div className="flex items-center space-x-2.5 shrink-0">
                  <button
                    onClick={() =>
                      navigate(
                        `/providers/${selectedProvider.id || (selectedProvider as any)._id}/analysis`
                      )
                    }
                    className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-2xs"
                    title={`View complete gym and revenue analysis for ${selectedProvider.name}`}
                  >
                    <TrendingUp className="h-4 w-4 text-[#00A389]" />
                    <span>Gym Analysis</span>
                  </button>

                  {isBlocked ? (
                    <button
                      onClick={() => handleUnblock(selectedProvider.id, selectedProvider.name)}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Check className="h-4 w-4" />
                      <span>Reactivate Provider</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => triggerBlockModal(selectedProvider.id, selectedProvider.name)}
                      className="px-4 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 font-bold text-xs flex items-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <Ban className="h-4 w-4" />
                      <span>Block Provider</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Provider Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block">Business Name</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block truncate">
                    {selectedProvider.businessName || `${selectedProvider.name} Fitness`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Mobile Number</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block font-mono">
                    {selectedProvider.phone}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">Email Address</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block truncate">
                    {selectedProvider.email}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block">GST Number</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block font-mono">
                    {selectedProvider.gstNumber || '32ABCDE1234F1Z5'}
                  </span>
                </div>
              </div>
            </div>

            {/* 3. The 2 TABS Container */}
            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
              {/* Tab Switcher Headers */}
              <div className="px-6 pt-4 border-b border-slate-200/80 flex items-center space-x-2 bg-slate-50/50">
                <button
                  onClick={() => setSearchParams({ tab: 'gyms' })}
                  className={`pb-3.5 px-4 text-xs font-black transition-all border-b-2 flex items-center space-x-2 cursor-pointer ${
                    activeTab === 'gyms'
                      ? 'border-[#00A389] text-[#00A389]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  <span>Gyms ({providerGyms.length})</span>
                </button>

                <button
                  onClick={() => setSearchParams({ tab: 'leads' })}
                  className={`pb-3.5 px-4 text-xs font-black transition-all border-b-2 flex items-center space-x-2 cursor-pointer ${
                    activeTab === 'leads'
                      ? 'border-[#00A389] text-[#00A389]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Customer Leads ({providerLeadsList.length})</span>
                </button>
              </div>

              {/* TAB 1: GYMS LIST */}
              {activeTab === 'gyms' && (
                <div className="p-6 space-y-4">
                  {/* Gym Search Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="relative flex-1 max-w-md">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={gymSearchQuery}
                        onChange={(e) => setGymSearchQuery(e.target.value)}
                        placeholder="Search gyms by name, address, or city..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-[#00A389] focus:bg-white transition-colors"
                      />
                      {gymSearchQuery && (
                        <button
                          onClick={() => setGymSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    <span className="text-xs text-slate-400 font-medium">
                      Showing {filteredGyms.length} of {providerGyms.length} gyms
                    </span>
                  </div>

                  {/* Gyms Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40">
                          <th className="py-3 px-4">Gym Name & Location</th>
                          <th className="py-3 px-4">City</th>
                          <th className="py-3 px-4">Pass Rates</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {filteredGyms.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="text-center py-12 text-slate-400">
                              <Dumbbell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                              <p className="font-bold text-slate-700">No gyms found</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {gymSearchQuery ? `No gyms matching "${gymSearchQuery}"` : 'No gyms registered under this provider.'}
                              </p>
                            </td>
                          </tr>
                        ) : (
                          filteredGyms.map((gym, gymIdx) => {
                            const gymDisplayId = formatGymId(gym.gymId, gymIdx);
                            const targetGymId = gym.id || (gym as any)._id;

                            return (
                              <tr key={gym.id || gymIdx} className="hover:bg-slate-50/60 transition-colors">
                                {/* Gym Name & ID */}
                                <td className="py-4 px-4">
                                  <button
                                    onClick={() => navigate(`/gyms/${targetGymId}`)}
                                    className="font-bold text-slate-900 text-sm hover:text-[#00A389] hover:underline cursor-pointer block text-left"
                                  >
                                    {gym.gymName}
                                  </button>
                                  <span className="text-xs text-slate-400 font-normal mt-0.5 block truncate max-w-xs">
                                    {gym.address || 'Address not specified'}
                                  </span>
                                  <div className="mt-1">
                                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-mono font-bold text-slate-700">
                                      {gymDisplayId}
                                    </span>
                                  </div>
                                </td>

                                {/* City */}
                                <td className="py-4 px-4 text-slate-600 font-medium">
                                  {gym.city || 'Kochi'}
                                </td>

                                {/* Pass Rates */}
                                <td className="py-4 px-4 text-slate-600">
                                  <div className="font-bold text-slate-800">
                                    ₹{gym.dayPassPrice || 150} <span className="text-[10px] font-normal text-slate-400">/day</span>
                                  </div>
                                  <div className="text-[11px] text-slate-500">
                                    ₹{gym.monthlyMembershipPrice || 2000} <span className="text-[10px] font-normal text-slate-400">/mo</span>
                                  </div>
                                </td>

                                {/* Status */}
                                <td className="py-4 px-4">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                      gym.status === 'Live' || gym.status === 'APPROVED'
                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                    }`}
                                  >
                                    {gym.status === 'Live' || gym.status === 'APPROVED'
                                      ? 'Live'
                                      : 'Pending'}
                                  </span>
                                </td>

                                {/* Action to Gym Details Page */}
                                <td className="py-4 px-4 text-right">
                                  <button
                                    onClick={() => navigate(`/gyms/${targetGymId}`)}
                                    className="inline-flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] font-bold text-xs cursor-pointer transition-colors shadow-2xs"
                                  >
                                    <span>View Gym Details</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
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
              )}

              {/* TAB 2: CUSTOMER LEADS */}
              {activeTab === 'leads' && (
                <div className="p-6 space-y-4">
                  {/* Filters Bar: Search + Gym Filter + Status Tabs */}
                  <div className="space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      {/* Lead Search Query */}
                      <div className="relative flex-1 max-w-md">
                        <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="text"
                          value={leadSearchQuery}
                          onChange={(e) => {
                            setLeadSearchQuery(e.target.value);
                            setLeadPage(1);
                          }}
                          placeholder="Search customer name, phone, email, or gym..."
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-8 py-2 text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:border-[#00A389] focus:bg-white transition-colors"
                        />
                        {leadSearchQuery && (
                          <button
                            onClick={() => {
                              setLeadSearchQuery('');
                              setLeadPage(1);
                            }}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Gym Filter Dropdown under this Provider */}
                      <div className="relative">
                        <select
                          value={selectedGymLeadFilter}
                          onChange={(e) => {
                            setSelectedGymLeadFilter(e.target.value);
                            setLeadPage(1);
                          }}
                          className="appearance-none bg-slate-50 border border-slate-200 rounded-xl px-3 pr-8 py-2 text-xs font-bold text-slate-700 focus:outline-hidden focus:border-[#00A389] cursor-pointer"
                        >
                          <option value="All">All gyms under {selectedProvider.name} ({providerLeadsList.length})</option>
                          {providerGyms.map((g) => {
                            const countForGym = providerLeadsList.filter(
                              (l) => l.gymName.toLowerCase().trim() === g.gymName.toLowerCase().trim()
                            ).length;
                            return (
                              <option key={g.id || (g as any)._id} value={g.gymName}>
                                {g.gymName} ({countForGym})
                              </option>
                            );
                          })}
                        </select>
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                            ? providerLeadsList.length
                            : providerLeadsList.filter(
                                (l) => l.status.toLowerCase() === st.toLowerCase()
                              ).length;
                        const isSelected = selectedStatusLeadFilter === st;
                        return (
                          <button
                            key={st}
                            onClick={() => {
                              setSelectedStatusLeadFilter(st);
                              setLeadPage(1);
                            }}
                            className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              isSelected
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

                  {/* Leads Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[700px]">
                      <thead>
                        <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/40">
                          <th className="py-3 px-4">Customer</th>
                          <th className="py-3 px-4">Contact</th>
                          <th className="py-3 px-4">Gym Facility</th>
                          <th className="py-3 px-4">Visit Date & Time</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {paginatedLeads.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-slate-400">
                              <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                              <p className="font-bold text-slate-700">No leads found</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                No leads match your selected search or filter criteria.
                              </p>
                            </td>
                          </tr>
                        ) : (
                          paginatedLeads.map((lead) => {
                            const isClosed = lead.status === 'Closed' || lead.status === 'CLOSED';
                            const isContacted = lead.status === 'Contacted' || lead.status === 'CONTACTED';
                            const isNew = lead.status === 'New' || lead.status === 'NEW';

                            return (
                              <tr key={lead.id} className="hover:bg-slate-50/60 transition-colors">
                                {/* Customer */}
                                <td className="py-4 px-4">
                                  <span className="font-bold text-slate-900 block">
                                    {lead.customerName}
                                  </span>
                                  <span className="text-[11px] text-slate-400 block font-mono">
                                    {lead.id}
                                  </span>
                                </td>

                                {/* Contact */}
                                <td className="py-4 px-4 font-mono font-medium text-slate-700">
                                  <div>{lead.customerPhone}</div>
                                  {lead.customerEmail && (
                                    <div className="text-[11px] text-slate-400 font-sans truncate max-w-[150px]">
                                      {lead.customerEmail}
                                    </div>
                                  )}
                                </td>

                                {/* Gym Facility */}
                                <td className="py-4 px-4 text-slate-800 font-semibold">
                                  <div>{lead.gymName}</div>
                                  <div className="text-[11px] text-slate-400 font-normal">{lead.gymCity}</div>
                                </td>

                                {/* Visit Date & Time */}
                                <td className="py-4 px-4 text-slate-600">
                                  <div className="font-bold text-slate-800">{lead.visitDate}</div>
                                  <div className="text-[11px] text-slate-400">{lead.time}</div>
                                </td>

                                {/* Status */}
                                <td className="py-4 px-4">
                                  <span
                                    className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                      isClosed
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : isContacted
                                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                                        : isNew
                                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    <span
                                      className={`w-1.5 h-1.5 rounded-full ${
                                        isClosed ? 'bg-emerald-500' : isContacted ? 'bg-blue-500' : 'bg-amber-500'
                                      }`}
                                    />
                                    <span>{lead.status}</span>
                                  </span>
                                </td>

                                {/* Actions */}
                                <td className="py-4 px-4 text-right">
                                  <button
                                    onClick={() => setSelectedLeadForModal(lead)}
                                    className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer transition-colors shadow-2xs"
                                  >
                                    Details
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Centered Pagination for Leads */}
                  {filteredLeads.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
                      <div className="sm:w-1/3 text-center sm:text-left">
                        <span>
                          Showing{' '}
                          <strong className="text-slate-800 font-bold">
                            {(leadPage - 1) * leadPageSize + 1}
                          </strong>{' '}
                          to{' '}
                          <strong className="text-slate-800 font-bold">
                            {Math.min(leadPage * leadPageSize, filteredLeads.length)}
                          </strong>{' '}
                          of <strong className="text-slate-800 font-bold">{filteredLeads.length}</strong> leads
                        </span>
                      </div>

                      <div className="sm:w-1/3 flex items-center justify-center space-x-1.5">
                        <button
                          onClick={() => setLeadPage((p) => Math.max(1, p - 1))}
                          disabled={leadPage <= 1}
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors shadow-2xs"
                          title="Previous page"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>

                        {Array.from({ length: totalLeadPages }, (_, i) => i + 1).map((pNum) => {
                          if (
                            totalLeadPages > 6 &&
                            pNum !== 1 &&
                            pNum !== totalLeadPages &&
                            Math.abs(pNum - leadPage) > 1
                          ) {
                            if (pNum === 2 || pNum === totalLeadPages - 1) {
                              return (
                                <span key={pNum} className="px-1 text-slate-400 select-none">
                                  ...
                                </span>
                              );
                            }
                            return null;
                          }

                          const isActive = pNum === leadPage;
                          return (
                            <button
                              key={pNum}
                              onClick={() => setLeadPage(pNum)}
                              className={`min-w-8 h-8 px-2.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                                isActive
                                  ? 'bg-[#00A389] text-white shadow-2xs'
                                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                              }`}
                            >
                              {pNum}
                            </button>
                          );
                        })}

                        <button
                          onClick={() => setLeadPage((p) => Math.min(totalLeadPages, p + 1))}
                          disabled={leadPage >= totalLeadPages}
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
              )}
            </div>

            {/* Lead Details Modal */}
            {selectedLeadForModal && (
              <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
                <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-black text-slate-900 tracking-tight">
                        Lead Details - {selectedLeadForModal.customerName}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Inquiry under {selectedProvider.name}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedLeadForModal(null)}
                      className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="p-6 space-y-3 text-xs">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-2.5">
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <span className="text-slate-500 font-medium">Customer Name</span>
                        <span className="font-bold text-slate-900">{selectedLeadForModal.customerName}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <span className="text-slate-500 font-medium">Contact Phone</span>
                        <span className="font-bold text-slate-900 font-mono">{selectedLeadForModal.customerPhone}</span>
                      </div>
                      {selectedLeadForModal.customerEmail && (
                        <div className="flex justify-between py-1 border-b border-slate-200/60">
                          <span className="text-slate-500 font-medium">Email Address</span>
                          <span className="font-semibold text-slate-800">{selectedLeadForModal.customerEmail}</span>
                        </div>
                      )}
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <span className="text-slate-500 font-medium">Gym Facility</span>
                        <span className="font-bold text-slate-900">{selectedLeadForModal.gymName}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-200/60">
                        <span className="text-slate-500 font-medium">Visit Date & Time</span>
                        <span className="font-bold text-slate-900">
                          {selectedLeadForModal.visitDate} at {selectedLeadForModal.time || '10:00 AM'}
                        </span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-500 font-medium">Status</span>
                        <span className="font-bold text-[#00A389]">{selectedLeadForModal.status}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
                    <button
                      onClick={() => setSelectedLeadForModal(null)}
                      className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Fallback if provider not found */}
      {!isLoading && providerId && !selectedProvider && (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-4 my-8">
          <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Provider Not Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Could not find provider details for identifier <span className="font-mono font-bold text-slate-700">{providerId}</span>.
            </p>
          </div>
          <button
            onClick={() => navigate('/providers')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Gym Providers</span>
          </button>
        </div>
      )}

      {/* ========================================================= */}
      {/* 3. REGISTER NEW GYM PROVIDER MODAL                        */}
      {/* ========================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                Register New Gym Provider
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProvider} className="space-y-4">
              {/* 1. Full Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Alex Morgan"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all font-medium"
                />
              </div>

              {/* 2. Phone Number */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all font-medium"
                />
              </div>

              {/* 3. Email Address */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="e.g. alex@ironfitness.com"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all font-medium"
                />
              </div>

              {/* 4. Password (Auto-generated & Editable) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-teal-600" />
                    <span>Password *</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setNewPassword(generateRandomPassword())}
                    className="text-[11px] font-bold text-teal-700 hover:text-teal-900 flex items-center space-x-1 cursor-pointer"
                    title="Generate another secure password"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Regenerate</span>
                  </button>
                </div>

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Auto-generated secure password"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-20 py-2.5 text-xs text-slate-900 font-mono font-bold focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="p-1 text-slate-400 hover:text-slate-600 rounded-md cursor-pointer"
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(newPassword, 'modal-pass')}
                      className="p-1 text-slate-400 hover:text-teal-600 rounded-md cursor-pointer"
                      title="Copy password"
                    >
                      {copiedKey === 'modal-pass' ? (
                        <Check className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-sm cursor-pointer transition-colors"
                >
                  Save Provider
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. ADD GYM FOR THIS PROVIDER MODAL                        */}
      {/* ========================================================= */}
      {isAddGymModalOpen && selectedProvider && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Add Gym Facility
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Assigning new facility to provider <span className="font-bold text-slate-700">{selectedProvider.name}</span>
                </p>
              </div>
              <button
                onClick={() => setIsAddGymModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="bg-emerald-50 border border-emerald-200/90 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs text-emerald-800">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>
                  <strong>No Verification Needed:</strong> Admin additions are pre-approved and published Live immediately.
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddGymModalOpen(false);
                  navigate(`/gyms/new?providerId=${selectedProvider.id || (selectedProvider as any)._id}&providerName=${encodeURIComponent(selectedProvider.name)}`);
                }}
                className="text-[11px] font-bold text-[#00A389] hover:underline cursor-pointer ml-2 shrink-0 whitespace-nowrap"
              >
                Configure Full Slots →
              </button>
            </div>

            <form onSubmit={handleCreateGymForProvider} className="space-y-3.5">
              {/* Gym Name */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Gym Facility Name *
                </label>
                <input
                  type="text"
                  required
                  value={newGymName}
                  onChange={(e) => setNewGymName(e.target.value)}
                  placeholder="e.g. Urban Edge Gym & CrossFit"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-medium"
                />
              </div>

              {/* City and Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={newGymCity}
                    onChange={(e) => setNewGymCity(e.target.value)}
                    placeholder="e.g. Kochi, Bangalore"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Gym Type
                  </label>
                  <select
                    value={newGymType}
                    onChange={(e) => setNewGymType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-semibold"
                  >
                    <option value="Unisex">Unisex</option>
                    <option value="Men Only">Men Only</option>
                    <option value="Women Only">Women Only</option>
                  </select>
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Full Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={newGymAddress}
                  onChange={(e) => setNewGymAddress(e.target.value)}
                  placeholder="e.g. 45 Marine Drive, Kochi"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-medium"
                />
              </div>

              {/* Phone & Pricing */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Phone
                  </label>
                  <input
                    type="text"
                    value={newGymPhone}
                    onChange={(e) => setNewGymPhone(e.target.value)}
                    placeholder={selectedProvider.phone}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Day Pass (₹) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={newGymDayPass}
                    onChange={(e) => setNewGymDayPass(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-bold"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Monthly (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newGymMonthly}
                    onChange={(e) => setNewGymMonthly(Number(e.target.value))}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#00A389] font-bold"
                  />
                </div>
              </div>

              {/* Gym Rules */}
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  Gym Rules
                </label>
                <textarea
                  rows={2}
                  value={newGymRules}
                  onChange={(e) => setNewGymRules(e.target.value)}
                  placeholder="e.g. Carry clean indoor shoes, wipe down equipment after use..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] font-medium resize-y"
                />
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddGymModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs cursor-pointer transition-colors"
                >
                  Save & Publish Live
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 5. BLOCK PROVIDER MODAL WITH REASON TEXT BOX             */}
      {/* ========================================================= */}
      {isBlockModalOpen && providerToBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-rose-100 pb-3">
              <div className="flex items-center space-x-2">
                <span className="p-1.5 rounded-xl bg-rose-100 text-rose-700">
                  <Ban className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Block Provider Account
                </h3>
              </div>
              <button
                onClick={() => setIsBlockModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600">
              You are about to block <span className="font-black text-slate-900">{providerToBlock.name}</span>. This will suspend login access and hide their partner operations.
            </div>

            {/* Text Box to describe reason for block (as requested in wireframe) */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5">
                Reason for block *
              </label>
              <textarea
                required
                rows={3}
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="Describe reason for blocking this provider (e.g. Non-compliance, facility violations, payment default, customer complaints)..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:border-rose-500 focus:bg-white transition-all font-medium resize-none"
              />
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsBlockModalOpen(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBlock}
                disabled={!blockReasonInput.trim()}
                className="px-5 py-2.5 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM UNBLOCK MODAL */}
      <ConfirmModal
        isOpen={Boolean(unblockTarget)}
        onClose={() => setUnblockTarget(null)}
        onConfirm={handleConfirmUnblock}
        title="Unblock Gym Provider"
        itemName={unblockTarget?.name}
        itemType="Provider"
        description={`Are you sure you want to unblock provider "${unblockTarget?.name}"? They will regain access to their portal and their gyms will be reinstated.`}
        confirmText="Unblock"
        variant="primary"
        isLoading={isUnblocking}
      />
    </div>
  );
}
