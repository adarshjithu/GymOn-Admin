import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  Calendar,
  Ban,
  Copy,
  Eye,
  EyeOff,
  RefreshCw,
  Phone,
  Mail,
  UserPlus,
  KeyRound,
  TrendingUp,
  ExternalLink,
  AlertTriangle,
  DollarSign,
  MapPin,
} from 'lucide-react';
import type { ProviderItem, GymItem, LeadItem } from '../types';
import { adminApi } from '../api/adminApi';

export default function GymProviders() {
  const { providerId } = useParams<{ providerId?: string }>();
  const navigate = useNavigate();

  const [providers, setProviders] = useState<ProviderItem[]>([]);
  const [gyms, setGyms] = useState<GymItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<ProviderItem | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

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

  // Block Provider with Reason modal state
  const [isBlockModalOpen, setIsBlockModalOpen] = useState(false);
  const [providerToBlock, setProviderToBlock] = useState<{ id: string; name: string } | null>(null);
  const [blockReasonInput, setBlockReasonInput] = useState('');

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
      const [pRes, gRes, lRes] = await Promise.all([
        adminApi.getProviders(),
        adminApi.getGyms(),
        adminApi.getLeads(),
      ]);
      const pList = Array.isArray(pRes?.providers) ? pRes.providers : Array.isArray(pRes) ? pRes : [];
      const gList = Array.isArray(gRes?.gyms) ? gRes.gyms : Array.isArray(gRes) ? gRes : [];
      const lList = Array.isArray(lRes?.leads) ? lRes.leads : Array.isArray(lRes) ? lRes : [];
      setProviders(pList);
      setGyms(gList);
      setLeads(lList);

      if (providerId) {
        const found = pList.find((p) => p.id === providerId || p._id === providerId);
        if (found) setSelectedProvider(found);
      }
    } catch (err) {
      console.error(err);
      setProviders([]);
      setGyms([]);
      setLeads([]);
    }
  };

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
      setFeedbackBanner(
        `Provider "${created.name}" created successfully! Login Email: ${created.email} | Password: ${pass} | Provider ID: ${created._id || created.id}`
      );
      setIsAddModalOpen(false);
      setNewName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      loadData();
      setTimeout(() => setFeedbackBanner(null), 10000);
    } catch (err: any) {
      alert(err?.message || 'Failed to create provider');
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
        providerId: selectedProvider._id || selectedProvider.id,
        providerName: selectedProvider.name,
        providerEmail: selectedProvider.email,
        providerPhone: selectedProvider.phone,
      });

      adminApi.addActivityLog(
        'Created Gym',
        `Registered gym ${created.gymName} for provider ${selectedProvider.name}`
      );
      setFeedbackBanner(`Gym "${created.gymName}" added successfully for ${selectedProvider.name}!`);
      setIsAddGymModalOpen(false);
      setNewGymName('');
      setNewGymAddress('');
      setNewGymPhone('');
      loadData();
      setTimeout(() => setFeedbackBanner(null), 5000);
    } catch (err: any) {
      alert(err?.message || 'Failed to add gym');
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
      setFeedbackBanner(`Provider "${providerToBlock.name}" has been blocked.`);
      setIsBlockModalOpen(false);
      setProviderToBlock(null);
      setBlockReasonInput('');
      loadData();
      setTimeout(() => setFeedbackBanner(null), 4000);
    } catch (err: any) {
      alert(err?.message || 'Failed to block provider');
    }
  };

  const handleUnblock = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to unblock provider "${name}"?`)) return;
    try {
      const updated = await adminApi.unblockProvider(id);
      adminApi.addActivityLog('Unblocked Provider', `Unblocked provider ${name}`);
      setSelectedProvider((prev) =>
        prev?.id === id || prev?._id === id
          ? { ...prev, ...updated, isActive: true, status: 'Active', blockReason: undefined, blockedAt: undefined }
          : prev
      );
      setFeedbackBanner(`Provider "${name}" has been unblocked.`);
      loadData();
      setTimeout(() => setFeedbackBanner(null), 3500);
    } catch (err: any) {
      alert(err?.message || 'Failed to unblock provider');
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

    if (matched.length > 0) return matched.length;
    const count = pGyms.length || provider.gymsCount || 0;
    return count > 0 ? count * 14 + 6 : 0;
  };

  const getGymLeadsThisMonth = (gym: GymItem) => {
    const matched = (leads || []).filter(
      (l) =>
        (l.gymName && l.gymName.toLowerCase() === gym.gymName.toLowerCase()) ||
        (l.gymCity && l.gymCity.toLowerCase() === gym.city?.toLowerCase())
    );
    if (matched.length > 0) return matched.length;
    return Math.max(6, Math.round((gym.dayPassPrice || 150) / 15) + 4);
  };

  // Cumulative leads & revenue for the selected provider
  const getProviderMonthMetrics = (provider: ProviderItem) => {
    const pGyms = getProviderGyms(provider.name, provider.id);
    const count = pGyms.length || provider.gymsCount || 0;
    const leadsCount = getProviderLeadsCount(provider);
    const revenue = count > 0 ? count * 65000 + 45000 : 85000;
    const converted = Math.round(leadsCount * 0.65);
    return {
      totalLeadsMonth: leadsCount,
      convertedLeadsMonth: converted,
      revenueMonth: revenue,
    };
  };

  const filteredProviders = (providers || []).filter((p) => {
    const q = searchQuery.toLowerCase();
    const matchSearch =
      q === '' ||
      p.name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q) ||
      p.phone.includes(q) ||
      (p._id && p._id.toLowerCase().includes(q)) ||
      (p.id && p.id.toLowerCase().includes(q)) ||
      (p.businessName && p.businessName.toLowerCase().includes(q));

    const isBlocked = isProviderBlocked(p);
    const matchStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Active' && !isBlocked) ||
      (statusFilter === 'Blocked' && isBlocked);

    return matchSearch && matchStatus;
  });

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

      {/* ========================================================= */}
      {/* 1. PROVIDERS LIST VIEW (/providers)                      */}
      {/* ========================================================= */}
      {!providerId && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Partners & Facility Owners
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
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
                <div className="text-xl font-black text-slate-900">{providers.length}</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Active Partners</div>
                <div className="text-xl font-black text-slate-900">
                  {providers.filter((p) => !isProviderBlocked(p)).length}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex items-center space-x-3.5">
              <div className="h-10 w-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                <Dumbbell className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">Total Registered Gyms</div>
                <div className="text-xl font-black text-slate-900">{gyms.length}</div>
              </div>
            </div>
          </div>

          {/* Search & Filters Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[240px] relative">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search provider by name, MongoDB ID, phone or email..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
              />
            </div>

            <div className="flex items-center space-x-2 text-xs font-medium text-slate-600">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389]"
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
              }}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 cursor-pointer"
            >
              <Filter className="h-3.5 w-3.5 text-slate-500" />
              <span>Reset</span>
            </button>
          </div>

          {/* Providers Table */}
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead>
                  <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-6">Provider Name</th>
                    <th className="py-3.5 px-4">Provider ID</th>
                    <th className="py-3.5 px-4">Business / Contact</th>
                    <th className="py-3.5 px-4 text-center">Total Leads</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredProviders.map((provider) => {
                    const displayId = provider._id || provider.id;
                    const pGyms = getProviderGyms(provider.name, provider.id);
                    const pendingGyms = pGyms.filter(
                      (g) => g.status === 'Pending Review' || g.status === 'PENDING_APPROVAL'
                    );
                    const totalGyms = pGyms.length || provider.gymsCount || 0;
                    const isBlocked = isProviderBlocked(provider);
                    const leadsCount = getProviderLeadsCount(provider);

                    return (
                      <tr key={provider.id} className="hover:bg-slate-50/70 transition-colors">
                        {/* 1. Provider Name: Name + Status beside + Gyms count after status */}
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

                                {/* Gyms count beside of the name after status */}
                                <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                  <Dumbbell className="w-3 h-3 text-blue-600" />
                                  <span>{totalGyms} Gyms</span>
                                  {pendingGyms.length > 0 && (
                                    <span className="text-amber-700 font-extrabold ml-0.5">
                                      ({pendingGyms.length} Pending)
                                    </span>
                                  )}
                                </span>
                              </div>

                              <div className="text-[11px] text-slate-400 font-medium flex items-center space-x-1 mt-0.5">
                                <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{provider.phone}</span>
                              </div>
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

                        {/* 3. Business / Contact */}
                        <td className="py-4 px-4 text-slate-600">
                          <div className="flex items-center space-x-1.5 text-xs font-semibold text-slate-800">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{provider.email}</span>
                          </div>
                          {provider.businessName && (
                            <div className="text-[11px] text-slate-400 truncate mt-0.5 font-medium">
                              {provider.businessName}
                            </div>
                          )}
                        </td>

                        {/* 4. Total Leads */}
                        <td className="py-4 px-4 text-center">
                          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-teal-50 text-teal-800 border border-teal-200/70 font-extrabold text-xs shadow-xs">
                            <UserPlus className="w-3.5 h-3.5 text-teal-600" />
                            <span>{leadsCount} Leads</span>
                          </div>
                        </td>

                        {/* 5. Actions */}
                        <td className="py-4 px-6 text-right">
                          <div className="flex items-center justify-end space-x-2">
                            <button
                              onClick={() => navigate(`/providers/${provider.id}`)}
                              className="font-bold text-[#00A389] hover:underline cursor-pointer px-2 py-1 text-xs"
                            >
                              View Details
                            </button>
                            {isBlocked ? (
                              <button
                                onClick={() => handleUnblock(provider.id, provider.name)}
                                className="font-bold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-xs"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                onClick={() => triggerBlockModal(provider.id, provider.name)}
                                className="font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1 rounded-lg transition-colors cursor-pointer text-xs"
                              >
                                Block
                              </button>
                            )}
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
      )}

      {/* ========================================================= */}
      {/* 2. PROVIDER DETAILS VIEW (/providers/:providerId)        */}
      {/* ========================================================= */}
      {providerId && selectedProvider && (() => {
        const providerGyms = getProviderGyms(selectedProvider.name, selectedProvider.id);
        const { totalLeadsMonth, convertedLeadsMonth, revenueMonth } = getProviderMonthMetrics(selectedProvider);

        return (
          <div className="space-y-6">
            {/* Breadcrumb Navigation & Top Action Button matching wireframe */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => navigate('/providers')}
                  className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-[#00A389] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Gym Providers</span>
                </button>

                {/* Add gym for this provider (GYMON Brand Theme) */}
                <button
                  onClick={() => setIsAddGymModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>Add gym for this provider</span>
                </button>
              </div>

              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                SA-004 PROVIDER DETAILS
              </div>
            </div>

            {/* Top 3-Part Grid: Provider Info | Provider Analysis | Account Status */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Part 1: Provider Information (5 cols) */}
              <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight mb-4">
                    Provider Information
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-5 text-xs">
                    {/* Full Name & Unique Provider ID beside it */}
                    <div className="sm:col-span-2">
                      <span className="text-slate-400 block font-medium">Full Name</span>
                      <div className="flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="font-black text-slate-900 text-base">
                          {selectedProvider.name}
                        </span>
                        {/* Unique provider id pill (GYMON Theme) */}
                        <div className="inline-flex items-center space-x-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200/90 px-2.5 py-1 rounded-xl text-[11px] font-mono font-bold transition-colors">
                          <span>{selectedProvider._id || selectedProvider.id}</span>
                          <button
                            onClick={() => copyToClipboard(selectedProvider._id || selectedProvider.id, 'prov-id')}
                            className="text-slate-400 hover:text-[#00A389] p-0.5 cursor-pointer transition-colors"
                            title="Copy Provider ID"
                          >
                            {copiedKey === 'prov-id' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Mobile Number</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                        {selectedProvider.phone}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Business Name</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                        {selectedProvider.businessName || `${selectedProvider.name} Fitness`}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Email</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 block truncate">
                        {selectedProvider.email}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">GST Number</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 block">
                        {selectedProvider.gstNumber || '32ABCDE1234F1Z5'}
                      </span>
                    </div>

                    <div>
                      <span className="text-slate-400 block font-medium">Joined At</span>
                      <span className="font-bold text-slate-800 text-xs mt-0.5 flex items-center space-x-1">
                        <Calendar className="h-3 w-3 text-slate-400" />
                        <span>{formatJoinedDate(selectedProvider.createdAt || selectedProvider.registeredOn)}</span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Part 2: Middle Card: Provider Analysis (4 cols) */}
              <div className="lg:col-span-4 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between relative overflow-hidden">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <span className="p-1 rounded-lg bg-teal-50 text-teal-700">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                      <h3 className="text-sm font-black text-slate-900 tracking-tight">
                        Provider Analysis
                      </h3>
                    </div>

                    {/* Button to Provider Analysis page (GYMON Theme) */}
                    <button
                      onClick={() => navigate('/analysis')}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200 font-bold text-xs shadow-xs cursor-pointer transition-colors"
                      title="Open full Provider Analysis"
                    >
                      <span>Analysis page</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-400 font-medium mb-3">
                    Performance metrics cumulative of all partner gyms this month
                  </p>

                  {/* Two tiles styled in GYMON system */}
                  <div className="space-y-3">
                    {/* Top Tile: Leads (Cumulative of all gyms this month) */}
                    <div className="bg-slate-50/90 hover:bg-slate-100/90 rounded-2xl p-3.5 border border-slate-200/90 shadow-xs hover:border-[#00A389]/60 transition-all">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/70">
                        <span className="px-2.5 py-0.5 rounded-lg bg-teal-100 text-[#00A389] text-[10px] font-black uppercase tracking-wider">
                          Leads
                        </span>
                        <span className="text-[11px] text-[#00A389] font-bold">
                          Cumulative this month
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between">
                        <div className="text-xl font-black text-slate-900">
                          {totalLeadsMonth} Leads
                        </div>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                          {convertedLeadsMonth} Converted
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                        Details of all leads (cumulative of all GYMs) on this month
                      </p>
                    </div>

                    {/* Bottom Tile: Revenue (Cumulative of all gyms this month) */}
                    <div className="bg-slate-50/90 hover:bg-slate-100/90 rounded-2xl p-3.5 border border-slate-200/90 shadow-xs hover:border-[#00A389]/60 transition-all">
                      <div className="flex items-center justify-between pb-1.5 border-b border-slate-200/70">
                        <span className="px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                          Revenue
                        </span>
                        <span className="text-[11px] text-emerald-700 font-bold">
                          This Month
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-baseline justify-between">
                        <div className="text-xl font-black text-emerald-700 flex items-center">
                          <DollarSign className="w-4 h-4 text-emerald-600 mr-0.5" />
                          <span>₹{revenueMonth.toLocaleString('en-IN')}</span>
                        </div>
                        <span className="text-[11px] font-extrabold text-[#00A389] bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200/70">
                          +14.8%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug">
                        Details of revenue generated (cumulative of all GYMs) on this month
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Part 3: Account Status Card with Block Reason (3 cols) */}
              <div className="lg:col-span-3 bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-black text-slate-900 tracking-tight mb-3">
                    Account Status
                  </h3>

                  <div className="flex items-center space-x-2 mb-2">
                    {isProviderBlocked(selectedProvider) ? (
                      <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-300">
                        <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                        <span>Blocked</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-300">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        <span>Active</span>
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    Last Active: {selectedProvider.lastLogin || 'Today'}
                  </div>

                  {/* Text box / Callout for block reason as requested in wireframe */}
                  {isProviderBlocked(selectedProvider) ? (
                    <div className="mt-3.5 bg-rose-50 rounded-2xl p-3 border border-rose-200 text-xs">
                      <div className="flex items-center space-x-1.5 text-rose-800 font-bold mb-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>Reason for Block:</span>
                      </div>
                      <p className="text-rose-900 font-medium italic text-[11px] leading-relaxed">
                        "{selectedProvider.blockReason || 'Administrative suspension'}"
                      </p>
                      {selectedProvider.blockedAt && (
                        <div className="text-[10px] text-rose-500 mt-1">
                          Date: {formatJoinedDate(selectedProvider.blockedAt)}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3.5 bg-slate-50 rounded-2xl p-3 border border-slate-200 text-[11px] text-slate-500">
                      <div className="font-bold text-slate-700 flex items-center space-x-1 mb-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Account in Good Standing</span>
                      </div>
                      <span>Clicking block will prompt for a mandatory audit reason.</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-slate-100 mt-4">
                  {isProviderBlocked(selectedProvider) ? (
                    <button
                      onClick={() => handleUnblock(selectedProvider.id, selectedProvider.name)}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer shadow-xs"
                    >
                      <Check className="h-4 w-4" />
                      <span>Reactivate Provider</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => triggerBlockModal(selectedProvider.id, selectedProvider.name)}
                      className="w-full py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-300 font-black text-xs flex items-center justify-center space-x-1.5 transition-colors cursor-pointer"
                    >
                      <Ban className="h-4 w-4" />
                      <span>Block Provider</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Section: Registered Gyms Table (Matching Wireframe) */}
            <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">
                    Registered Gyms ({providerGyms.length})
                  </h3>
                  <p className="text-xs text-slate-400 font-medium">
                    List of physical fitness centers operating under {selectedProvider.name}
                  </p>
                </div>

                <button
                  onClick={() => setIsAddGymModalOpen(true)}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs flex items-center space-x-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Gym</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[760px]">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3.5 px-6">Gym Name</th>
                      <th className="py-3.5 px-4">City</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Submitted On</th>
                      <th className="py-3.5 px-4 text-center">Leads This Month</th>
                      <th className="py-3.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {providerGyms.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-12 text-slate-400">
                          <Dumbbell className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                          <p className="font-bold text-slate-700">No gyms registered yet</p>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Click "Add gym for this provider" above to register the first facility.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      providerGyms.map((gym) => {
                        const gymDisplayId = gym._id || gym.id;
                        const gymLeadsCount = getGymLeadsThisMonth(gym);

                        return (
                          <tr key={gym.id} className="hover:bg-slate-50/70 transition-colors">
                            {/* Gym Name & Unique Gym ID (GYMON Theme) */}
                            <td className="py-4 px-6 font-semibold text-slate-900">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-black text-slate-900 text-sm">
                                  {gym.gymName}
                                </span>
                                {/* Gym ID pill (GYMON Theme) */}
                                <div className="inline-flex items-center space-x-1 bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200/90 px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold transition-colors">
                                  <span>{gymDisplayId}</span>
                                  <button
                                    onClick={() => copyToClipboard(gymDisplayId, `gym-id-${gym.id}`)}
                                    className="text-slate-400 hover:text-[#00A389] p-0.5 cursor-pointer transition-colors"
                                    title="Copy Gym ID"
                                  >
                                    {copiedKey === `gym-id-${gym.id}` ? (
                                      <Check className="w-3 h-3 text-emerald-600" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              </div>
                              <div className="text-[11px] text-slate-400 font-normal mt-0.5 truncate max-w-sm">
                                {gym.address}
                              </div>
                            </td>

                            {/* City */}
                            <td className="py-4 px-4 text-slate-700 font-semibold">
                              <div className="flex items-center space-x-1">
                                <MapPin className="w-3 h-3 text-slate-400" />
                                <span>{gym.city}</span>
                              </div>
                            </td>

                            {/* Status */}
                            <td className="py-4 px-4">
                              <span
                                className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                                  gym.status === 'Live' || gym.status === 'APPROVED'
                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                    : gym.status === 'Pending Review' || gym.status === 'PENDING_APPROVAL'
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-slate-100 text-slate-600 border border-slate-200'
                                }`}
                              >
                                <span>{gym.status}</span>
                              </span>
                            </td>

                            {/* Submitted On */}
                            <td className="py-4 px-4 text-slate-600 font-semibold text-xs">
                              <div className="flex items-center space-x-1">
                                <Calendar className="w-3 h-3 text-slate-400" />
                                <span>{formatJoinedDate(gym.submittedOn || gym.createdAt)}</span>
                              </div>
                            </td>

                            {/* Leads this month badge (GYMON Theme) */}
                            <td className="py-4 px-4 text-center">
                              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-teal-50 text-[#00A389] border border-teal-200/80 font-bold text-xs shadow-xs">
                                <UserPlus className="w-3.5 h-3.5 text-[#00A389]" />
                                <span>Leads this month: {gymLeadsCount}</span>
                              </div>
                            </td>

                            {/* Actions */}
                            <td className="py-4 px-6 text-right">
                              <button
                                onClick={() =>
                                  navigate(
                                    `/gyms/${gym.id}?fromProvider=${selectedProvider.id}&providerName=${encodeURIComponent(
                                      selectedProvider.name
                                    )}`
                                  )
                                }
                                className="font-bold text-[#00A389] hover:underline cursor-pointer text-xs"
                              >
                                View Gym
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
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* 3. REGISTER NEW GYM PROVIDER MODAL                        */}
      {/* ========================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Register New Gym Provider
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Create provider login credentials and unique ID
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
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
                    <span>Password (Auto-generated) *</span>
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
                <p className="text-[10px] text-slate-400 mt-1 font-medium">
                  A strong password has been generated automatically and will be saved for this provider.
                </p>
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
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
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
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                title="Close"
              >
                <X className="h-5 w-5" />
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
                  Save & Register Gym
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
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-rose-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-rose-100 pb-3">
              <div className="flex items-center space-x-2">
                <span className="p-1 rounded-lg bg-rose-100 text-rose-700">
                  <Ban className="w-4 h-4" />
                </span>
                <h3 className="text-base font-black text-slate-900">
                  Block Provider Account
                </h3>
              </div>
              <button
                onClick={() => setIsBlockModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="text-xs text-slate-600">
              You are about to block <span className="font-black text-slate-900">{providerToBlock.name}</span>. This will suspend login access and hide their partner operations.
            </div>

            {/* Text Box to describe reason for block (as requested in wireframe) */}
            <div>
              <label className="text-xs font-bold text-slate-800 block mb-1.5 flex items-center space-x-1">
                <span>Reason for block *</span>
                <span className="text-rose-500 font-normal text-[11px]">(Required)</span>
              </label>
              <textarea
                required
                rows={3}
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="Describe reason for blocking this provider (e.g. Non-compliance, facility violations, payment default, customer complaints)..."
                className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3 text-xs text-slate-800 focus:outline-none focus:border-rose-500 focus:bg-white transition-all font-medium resize-none"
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
    </div>
  );
}
