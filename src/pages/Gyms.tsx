import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useOutletContext, useSearchParams, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Building2,
  CheckCircle2,
  Clock,
  PauseCircle,
  Search,
  LayoutGrid,
  List as ListIcon,
  MapPin,
  Eye,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Check,
  XCircle,
  Trash2,
  ChevronDown,
  ArrowLeft,
  Sparkles,
  Calendar,
  Layers,
  ExternalLink,
  Copy,
  Tag,
  ChevronRight,
  TrendingUp,
  Filter,
  X,
  Users,
  History,
  BarChart2,
  Edit2,
} from 'lucide-react';
import type { GymItem, LeadItem } from '../types';
import { adminApi } from '../api/adminApi';
import GymReviewModal from '../components/gyms/GymReviewModal';
import { GymsListSkeleton, GymDetailsSkeleton } from '../components/skeletons';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatGymId } from '../utils/idUtils';

export default function Gyms() {
  const { gymId } = useParams<{ gymId?: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { refreshPendingCount } = useOutletContext<{ refreshPendingCount?: () => void }>() || {};

  // Smart back navigation parameters
  const fromProviderId = searchParams.get('fromProvider') || (location.state as any)?.fromProviderId;
  const fromProviderName = searchParams.get('providerName') || (location.state as any)?.fromProviderName;

  const mapStatusParam = (param: string | null): 'ALL' | 'PENDING_APPROVAL' | 'APPROVED' | 'INACTIVE' => {
    const norm = (param || '').toLowerCase().trim();
    if (norm === 'pending' || norm === 'pending_approval') return 'PENDING_APPROVAL';
    if (norm === 'approved' || norm === 'live') return 'APPROVED';
    if (norm === 'inactive' || norm === 'rejected' || norm === 'draft') return 'INACTIVE';
    return 'ALL';
  };

  const [gyms, setGyms] = useState<GymItem[]>([]);
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING_APPROVAL' | 'APPROVED' | 'INACTIVE'>(() =>
    mapStatusParam(searchParams.get('status'))
  );

  useEffect(() => {
    const statusParam = searchParams.get('status');
    if (statusParam !== null) {
      setStatusFilter(mapStatusParam(statusParam));
    }
  }, [searchParams]);
  const [sortBy, setSortBy] = useState<'recently' | 'price-asc' | 'price-desc' | 'name'>('recently');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  // Modal review state
  const [selectedGymForModal, setSelectedGymForModal] = useState<GymItem | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState<boolean>(false);
  const [isPriceHistoryModalOpen, setIsPriceHistoryModalOpen] = useState<boolean>(false);
  const [isEditingRules, setIsEditingRules] = useState<boolean>(false);
  const [rulesInput, setRulesInput] = useState<string>('');
  const [isSavingRules, setIsSavingRules] = useState<boolean>(false);

  // Active photo lightbox/preview
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  // Gym Details Analytics Filter State
  const [gymFilterType, setGymFilterType] = useState<'all' | 'monthly' | 'yearly'>('all');
  const [selectedGymMonth, setSelectedGymMonth] = useState<string>('2025-07');
  const [selectedGymYear, setSelectedGymYear] = useState<string>('2025');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const [feedbackBanner, setFeedbackBanner] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  const [confirmConfig, setConfirmConfig] = useState<{
    title: string;
    description: string;
    itemName?: string;
    itemType?: string;
    confirmText?: string;
    variant?: 'danger' | 'warning' | 'primary';
    action: () => Promise<void>;
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);

  const fetchGyms = async () => {
    try {
      setIsLoading(true);
      const [gRes, lRes] = await Promise.all([
        adminApi.getGyms(),
        adminApi.getLeads(),
      ]);
      const list = Array.isArray(gRes?.gyms) ? gRes.gyms : Array.isArray(gRes) ? gRes : [];
      setGyms(list);
      const lList = Array.isArray(lRes?.leads) ? lRes.leads : Array.isArray(lRes) ? lRes : [];
      setLeads(lList);
    } catch (err: any) {
      console.error('Failed to load gyms or master data:', err);
      setGyms([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchGyms();
  }, []);

  // Interactive analytics hover states for Gym Details
  const [hoveredGymMonthIndex, setHoveredGymMonthIndex] = useState<number | null>(null);
  const [hoveredGymRevMonthIndex, setHoveredGymRevMonthIndex] = useState<number | null>(null);

  const [singleFetchedGym, setSingleFetchedGym] = useState<GymItem | null>(null);

  useEffect(() => {
    if (gymId) {
      const cleanGymId = gymId.toLowerCase().trim();
      const found = gyms.find(
        (g) =>
          g.id?.toLowerCase() === cleanGymId ||
          g._id?.toLowerCase() === cleanGymId ||
          g.slug?.toLowerCase() === cleanGymId ||
          g.gymId?.toLowerCase() === cleanGymId
      );
      if (!found) {
        adminApi
          .getGymById(gymId)
          .then((fetched) => {
            if (fetched) setSingleFetchedGym(fetched);
          })
          .catch(() => {
            if (gymId.startsWith('g-')) {
              const parts = gymId.split('-');
              const provId = parts[1];
              const idx = parts[2] || '1';
              setSingleFetchedGym({
                id: gymId,
                _id: gymId,
                gymId: `GN-G-26-${String(idx).padStart(5, '0')}`,
                gymName: `Elite Fitness Facility ${idx}`,
                slug: `elite-fitness-${idx}`,
                city: 'Kochi',
                address: 'Panampilly Nagar, Main Avenue',
                status: 'APPROVED',
                dayPassPrice: 150,
                monthlyMembershipPrice: 2000,
                isApproved: true,
                isActive: true,
                providerId: provId,
                providerName: 'Partner Provider',
              } as unknown as GymItem);
            }
          });
      }
    }
  }, [gymId, gyms]);

  // When gymId route parameter is present, resolve the gym
  const detailGym = useMemo(() => {
    if (!gymId) return null;
    const cleanGymId = gymId.toLowerCase().trim();
    return (
      gyms.find(
        (g) =>
          g.id?.toLowerCase() === cleanGymId ||
          g._id?.toLowerCase() === cleanGymId ||
          g.slug?.toLowerCase() === cleanGymId ||
          g.gymId?.toLowerCase() === cleanGymId
      ) ||
      singleFetchedGym ||
      null
    );
  }, [gymId, gyms, singleFetchedGym]);

  // Compute gym-specific leads and revenue for analytics
  const gymLeadsList = useMemo(() => {
    if (!detailGym) return [];
    const gName = (detailGym.gymName || '').toLowerCase().trim();
    const gId = detailGym.id || detailGym._id;
    const matched = (leads || []).filter((l) => {
      const matchName = l.gymName && l.gymName.toLowerCase().trim() === gName;
      const matchId = (l as any).gymId && (l as any).gymId === gId;
      return matchName || matchId;
    });
    return matched;
  }, [detailGym, leads]);

  // Active Filter Period Display Label
  const activeGymFilterPeriodName = useMemo(() => {
    if (gymFilterType === 'all') return 'All Time (Aggregated)';
    if (gymFilterType === 'monthly') {
      const [y, m] = selectedGymMonth.split('-');
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      const monthName = monthNames[parseInt(m, 10) - 1] || 'July';
      return `${monthName} ${y}`;
    }
    return `Year ${selectedGymYear}`;
  }, [gymFilterType, selectedGymMonth, selectedGymYear]);

  // Target month abbreviation for active filter (e.g. 'Jul')
  const currentGymFilterMonthAbbr = useMemo(() => {
    if (gymFilterType !== 'monthly') return null;
    const [, mNum] = selectedGymMonth.split('-');
    const monthAbbrs = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return monthAbbrs[parseInt(mNum, 10) - 1] || 'Jul';
  }, [gymFilterType, selectedGymMonth]);

  // Filter gym leads strictly by selected performance window
  const filteredGymLeadsByPeriod = useMemo(() => {
    if (gymFilterType === 'all') {
      return gymLeadsList;
    }
    if (gymFilterType === 'monthly') {
      const [y, mNum] = selectedGymMonth.split('-');
      const monthAbbrs = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const targetMonthAbbr = monthAbbrs[parseInt(mNum, 10) - 1] || 'Jul';
      const targetYear = y || '2025';

      const matched = gymLeadsList.filter((l) => {
        const vDate = l.visitDate || '';
        const matchMonth = vDate.toLowerCase().includes(targetMonthAbbr.toLowerCase());
        const matchYear = vDate.includes(targetYear) || !vDate.includes('20');
        return matchMonth && matchYear;
      });
      return matched;
    }
    if (gymFilterType === 'yearly') {
      const targetYear = selectedGymYear || '2025';
      const matched = gymLeadsList.filter((l) => (l.visitDate || '').includes(targetYear));
      return matched;
    }
    return gymLeadsList;
  }, [gymLeadsList, gymFilterType, selectedGymMonth, selectedGymYear]);

  const gymLeadsCount = filteredGymLeadsByPeriod.length;
  const gymConvertedCount = filteredGymLeadsByPeriod.filter(
    (l) => l.status === 'Closed' || l.status === 'CLOSED'
  ).length;

  const gymRevenueBreakdown = useMemo(() => {
    if (!detailGym) {
      return { dayPass: 0, membership: 0, total: 0, dayPassPercent: 0, membershipPercent: 0 };
    }
    const dayPassRate = detailGym.dayPassPrice || 0;
    const memberRate = detailGym.monthlyMembershipPrice || 0;
    const dayPassRev = Math.max(0, gymLeadsCount - gymConvertedCount) * dayPassRate;
    const memberRev = Math.max(0, gymConvertedCount) * memberRate;
    const total = dayPassRev + memberRev;
    const memPercent = total > 0 ? Math.round((memberRev / total) * 100) : 0;
    const passPercent = total > 0 ? 100 - memPercent : 0;
    return {
      dayPass: dayPassRev,
      membership: memberRev,
      total,
      dayPassPercent: passPercent,
      membershipPercent: memPercent,
    };
  }, [detailGym, gymLeadsCount, gymConvertedCount]);

  // Monthly leads and conversion trend for this gym
  const monthlyGymTrendData = useMemo(() => {
    const monthOrder = ['Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];
    const groups: Record<string, { month: string; leads: number; converted: number }> = {};
    monthOrder.forEach((m) => {
      groups[m] = { month: m, leads: 0, converted: 0 };
    });

    if (gymLeadsList.length > 0) {
      gymLeadsList.forEach((l) => {
        const parts = (l.visitDate || '').trim().split(/\s+/);
        const m = parts.length >= 2 && monthOrder.includes(parts[1]) ? parts[1] : 'Jul';
        if (groups[m]) {
          groups[m].leads += 1;
          if (l.status === 'Closed' || l.status === 'CLOSED') {
            groups[m].converted += 1;
          }
        }
      });
    }

    return monthOrder.map((m) => {
      const d = groups[m];
      return {
        ...d,
        conversionRate: d.leads > 0 ? `${Math.round((d.converted / d.leads) * 100)}%` : '0%',
      };
    });
  }, [gymLeadsList]);

  // Monthly revenue breakdown for this gym
  const monthlyGymRevenueData = useMemo(() => {
    if (!detailGym) return [];
    const dayPassRate = detailGym.dayPassPrice || 0;
    const memberRate = detailGym.monthlyMembershipPrice || 0;

    return monthlyGymTrendData.map((d) => {
      const membershipRev = d.converted * memberRate;
      const dayPassRev = Math.max(0, d.leads - d.converted) * dayPassRate;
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
  }, [monthlyGymTrendData, detailGym]);

  const maxGymChartLeads = useMemo(() => {
    if (monthlyGymTrendData.length === 0) return 10;
    return Math.max(...monthlyGymTrendData.map((d) => d.leads), 1);
  }, [monthlyGymTrendData]);

  const maxGymChartRev = useMemo(() => {
    if (monthlyGymRevenueData.length === 0) return 10000;
    const maxVal = Math.max(...monthlyGymRevenueData.map((d) => d.totalRev), 1000);
    return Math.max(10000, Math.ceil(maxVal / 5000) * 5000);
  }, [monthlyGymRevenueData]);

  // Formatted holidays directly from database (holidayDates or holidays)
  const gymHolidays = useMemo(() => {
    if (!detailGym) return [];
    const rawDates = (detailGym as any)?.holidayDates;
    const rawHols = detailGym?.holidays;
    if (Array.isArray(rawDates) && rawDates.length > 0) {
      return rawDates.map((item: any, idx: number) => {
        if (typeof item === 'string' || item instanceof Date) {
          const d = new Date(item);
          const formatted = isNaN(d.getTime())
            ? String(item)
            : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
          return { date: formatted, name: 'Scheduled Holiday', isClosed: true };
        }
        if (typeof item === 'object' && item !== null) {
          const d = item.date ? new Date(item.date) : null;
          const formatted = d && !isNaN(d.getTime())
            ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
            : (item.date || `Holiday ${idx + 1}`);
          return {
            date: formatted,
            name: item.name || 'Facility Holiday',
            isClosed: item.isClosed !== false,
          };
        }
        return { date: String(item), name: 'Scheduled Holiday', isClosed: true };
      });
    }
    if (Array.isArray(rawHols) && rawHols.length > 0) {
      return rawHols.map((h: any, idx: number) => ({
        date: h.date || `Date ${idx + 1}`,
        name: h.name || 'Facility Holiday',
        isClosed: h.isClosed !== false,
      }));
    }
    return [];
  }, [detailGym]);

  // Formatted opening hours from database
  const formattedOpeningHours = useMemo(() => {
    if (!detailGym?.openingHours) return 'Not specified';
    const hours = detailGym.openingHours;
    if (typeof hours === 'string' && hours.trim()) return hours;
    if (Array.isArray(hours) && hours.length > 0) {
      const openSlots = hours.filter((h: any) => !h.isClosed);
      if (openSlots.length === 0) return 'Temporarily Closed';
      const first = openSlots[0];
      const allSame = openSlots.every((h: any) => h.open === first.open && h.close === first.close);
      if (allSame && openSlots.length === 7) {
        return `Daily: ${first.open} - ${first.close}`;
      }
      if (allSame) {
        return `${openSlots.length} days/week: ${first.open} - ${first.close}`;
      }
      return `${first.open} - ${first.close}`;
    }
    return 'Not specified';
  }, [detailGym]);

  // Compute metric counts
  const totalGyms = gyms.length;
  const pendingCount = gyms.filter(
    (g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review'
  ).length;
  const approvedCount = gyms.filter(
    (g) => g.status === 'APPROVED' || g.status === 'Live'
  ).length;
  const inactiveCount = gyms.filter(
    (g) => g.status === 'REJECTED' || g.status === 'DRAFT' || g.status === 'Draft' || g.status === 'Deactivated' || !g.isActive
  ).length;

  // Filter and Sort gyms
  const filteredGyms = useMemo(() => {
    return gyms
      .filter((gym) => {
        // Status tab filtering
        if (statusFilter === 'PENDING_APPROVAL') {
          if (gym.status !== 'PENDING_APPROVAL' && gym.status !== 'Pending Review') return false;
        } else if (statusFilter === 'APPROVED') {
          if (gym.status !== 'APPROVED' && gym.status !== 'Live') return false;
        } else if (statusFilter === 'INACTIVE') {
          if (
            gym.status !== 'REJECTED' &&
            gym.status !== 'DRAFT' &&
            gym.status !== 'Draft' &&
            gym.status !== 'Deactivated' &&
            gym.isActive
          )
            return false;
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = gym.gymName.toLowerCase().includes(q);
          const matchCity = gym.city?.toLowerCase().includes(q);
          const matchAddr = gym.address?.toLowerCase().includes(q);
          const matchProv =
            gym.providerName?.toLowerCase().includes(q) ||
            (gym as any).provider?.name?.toLowerCase().includes(q);
          const matchId = gym.gymId?.toLowerCase().includes(q);
          return matchName || matchCity || matchAddr || matchProv || matchId;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.dayPassPrice - b.dayPassPrice;
        if (sortBy === 'price-desc') return b.dayPassPrice - a.dayPassPrice;
        if (sortBy === 'name') return a.gymName.localeCompare(b.gymName);
        return 0; // Default: recently added
      });
  }, [gyms, searchQuery, statusFilter, sortBy]);

  const handleApprove = async (id: string) => {
    try {
      const updated = await adminApi.approveGym(id);
      adminApi.addActivityLog('Approved Gym', `Approved registration for ${updated.gymName}`);
      setGyms((prev) =>
        prev.map((g) => (g.id === id || g._id === id || g.slug === id ? updated : g))
      );
      if (refreshPendingCount) refreshPendingCount();
      toast.success(`Gym "${updated.gymName}" has been successfully approved and published Live!`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to approve gym.');
    }
  };

  const handleReject = async (id: string, reason?: string) => {
    try {
      const updated = await adminApi.rejectGym(id, reason);
      adminApi.addActivityLog('Rejected Gym', `Rejected gym registration ${updated.gymName}`);
      setGyms((prev) =>
        prev.map((g) => (g.id === id || g._id === id || g.slug === id ? updated : g))
      );
      if (refreshPendingCount) refreshPendingCount();
      toast.success(`Gym "${updated.gymName}" registration has been marked as rejected.`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to reject gym.');
    }
  };

  const handleDeactivate = (id: string, gymName?: string) => {
    setConfirmConfig({
      title: 'Deactivate Gym',
      description: 'Are you sure you want to deactivate this gym? Customers will no longer be able to purchase passes or check-in.',
      itemName: gymName || 'Gym Center',
      itemType: 'Gym',
      confirmText: 'Deactivate',
      variant: 'warning',
      action: async () => {
        try {
          const updated = await adminApi.updateGym(id, {
            status: 'Deactivated',
            isActive: false,
          });
          adminApi.addActivityLog('Deactivated Gym', `Deactivated ${updated.gymName}`);
          setGyms((prev) =>
            prev.map((g) => (g.id === id || g._id === id || g.slug === id ? updated : g))
          );
          if (refreshPendingCount) refreshPendingCount();
          toast.success(`Gym "${updated.gymName}" has been deactivated.`);
        } catch (err: any) {
          toast.error(err?.message || 'Failed to deactivate gym.');
        }
      },
    });
  };

  const handleDelete = (gym: GymItem) => {
    setConfirmConfig({
      title: 'Delete Gym Center',
      description: 'Are you sure you want to delete this gym center? All associated schedules and listing details will be permanently removed.',
      itemName: gym.gymName,
      itemType: 'Gym',
      confirmText: 'Delete Permanently',
      variant: 'danger',
      action: async () => {
        try {
          await adminApi.deleteGym(gym.id || gym._id || gym.slug);
          adminApi.addActivityLog('Deleted Gym', `Removed gym ${gym.gymName}`);
          setGyms((prev) => prev.filter((g) => g.id !== gym.id && g._id !== gym._id));
          if (refreshPendingCount) refreshPendingCount();
          toast.success(`Gym "${gym.gymName}" was permanently removed.`);
        } catch (err: any) {
          toast.error(err?.message || 'Failed to delete gym.');
        }
      },
    });
  };

  const handleUpdateGym = async (id: string, data: Partial<GymItem>) => {
    const updated = await adminApi.updateGym(id, data);
    setGyms((prev) =>
      prev.map((g) => (g.id === id || g._id === id || g.slug === id ? updated : g))
    );
    setSelectedGymForModal(updated);
  };

  // =========================================================================
  // VIEW 1: SA-005 GYM DETAILS (When URL is /gyms/:gymId)
  // =========================================================================
  if (gymId) {
    if (isLoading && !detailGym) {
      return <GymDetailsSkeleton />;
    }

    if (!detailGym) {
      return (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <Building2 className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-black text-slate-800">Gym Not Found</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            No registered gym matching identifier "{gymId}" could be located in the database.
          </p>
          <button
            onClick={() => navigate('/gyms')}
            className="px-5 py-2.5 rounded-xl bg-[#00A389] text-white text-xs font-bold shadow-md hover:bg-[#008f77] cursor-pointer"
          >
            Return to Gyms
          </button>
        </div>
      );
    }

    const isPending =
      detailGym.status === 'PENDING_APPROVAL' || detailGym.status === 'Pending Review';
    const isLive = detailGym.status === 'APPROVED' || detailGym.status === 'Live';

    const photos =
      detailGym.photos && detailGym.photos.length > 0
        ? detailGym.photos
        : [
          'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80',
          'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?auto=format&fit=crop&w=600&q=80',
          'https://images.unsplash.com/photo-1581009146145-b5ef050c2e1e?auto=format&fit=crop&w=600&q=80',
        ];

    return (
      <div className="space-y-6">
        {/* Breadcrumb Navigation & Action Buttons */}
        <div className="flex items-center justify-between">
          {fromProviderId ? (
            <button
              onClick={() => navigate(`/providers/${fromProviderId}`)}
              className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-[#00A389] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Provider {fromProviderName ? `(${fromProviderName})` : ''}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/gyms')}
              className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-[#00A389] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Gyms</span>
            </button>
          )}

          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigate(`/gyms/${detailGym._id || detailGym.id}/leads`)}
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200/90 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
              title={`View verified customer enquiries exclusively for ${detailGym.gymName}`}
            >
              <Users className="w-3.5 h-3.5 text-[#00A389]" />
              <span>View leads ({gymLeadsCount})</span>
            </button>
          </div>
        </div>

        {/* Feedback Alert Banner */}
        {feedbackBanner && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs transition-all ${feedbackBanner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedbackBanner.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
          >
            <div className="flex items-center space-x-2">
              {feedbackBanner.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{feedbackBanner.text}</span>
            </div>
            <button
              onClick={() => setFeedbackBanner(null)}
              className="font-bold underline hover:opacity-80 cursor-pointer ml-4"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Top Gym Header Card: Gym Info, Unique Gym ID, GYM Type, Leads & Revenue Tiles, Photo Thumbnail */}
        <div className="bg-white border border-slate-200/90 rounded-3xl p-6 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left Section (5 cols): Gym Name, Status, Unique Gym ID, Gym Type & Meta */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                  {detailGym.gymName}
                </h1>
                <span
                  className={`px-3 py-0.5 rounded-full text-xs font-bold border ${isLive
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                    : isPending
                      ? 'bg-slate-100 text-slate-700 border-slate-200'
                      : detailGym.status === 'Draft' || detailGym.status === 'DRAFT'
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-rose-50 text-rose-700 border-rose-300'
                    }`}
                >
                  {isLive ? 'Live' : isPending ? 'Pending Review' : detailGym.status}
                </span>
              </div>

              {/* Unique Gym ID & Gym Type Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Unique Gym ID button with 1-click copy */}
                <button
                  onClick={() => {
                    const idToCopy = formatGymId(detailGym.gymId);
                    copyToClipboard(idToCopy, `detail-gym-id-${idToCopy}`);
                  }}
                  title="Click to copy Unique Gym ID"
                  className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200/90 text-[11px] font-mono font-bold transition-all cursor-pointer shadow-2xs group"
                >
                  <span className="text-[10px] uppercase font-sans font-bold text-slate-400">Gym ID:</span>
                  <span>{formatGymId(detailGym.gymId)}</span>
                  {copiedKey === `detail-gym-id-${formatGymId(detailGym.gymId)}` ? (
                    <span className="text-emerald-600 font-sans font-bold text-[10px] flex items-center space-x-0.5">
                      <Check className="h-3 w-3" />
                      <span>Copied!</span>
                    </span>
                  ) : (
                    <Copy className="h-3 w-3 text-slate-400 group-hover:text-slate-700" />
                  )}
                </button>

                {/* GYM Type Badge */}
                <span className="inline-flex items-center space-x-1 px-3 py-1 rounded-xl bg-teal-50 text-[#00A389] border border-teal-200/80 text-[11px] font-bold">
                  <Tag className="h-3 w-3" />
                  <span>{detailGym.gymType || 'Unisex'}</span>
                </span>
              </div>

              {/* Provider Information & Submission Date */}
              <div className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Provider:{' '}
                  <button
                    onClick={() => {
                      if (detailGym.providerId) {
                        navigate(`/providers/${detailGym.providerId}`);
                      } else {
                        navigate('/providers');
                      }
                    }}
                    className="font-bold text-[#00A389] hover:underline cursor-pointer"
                  >
                    {detailGym.providerName || (detailGym as any).provider?.name || 'Partner Provider'}
                  </button>
                </span>
                <span>•</span>
                <span>Submitted On: {detailGym.submittedOn || '13 Jul 2025, 11:20 AM'}</span>
                {detailGym.approvedOn && (
                  <>
                    <span>•</span>
                    <span>Approved On: {detailGym.approvedOn}</span>
                  </>
                )}
              </div>
            </div>

            {/* Middle Section (4 cols): Leads & Revenue Interactive Tiles with Monthly / Yearly Filter */}
            <div className="lg:col-span-4 space-y-2.5">
              {/* Period Filter Toggle */}
              <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                <span className="text-[10px] uppercase font-black text-slate-400 tracking-wider">
                  Performance Metrics
                </span>
                <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  <button
                    onClick={() => {
                      setGymFilterType('monthly');
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${gymFilterType === 'monthly'
                      ? 'bg-white text-[#00A389] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    Monthly
                  </button>
                  <button
                    onClick={() => {
                      setGymFilterType('yearly');
                    }}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${gymFilterType === 'yearly'
                      ? 'bg-white text-[#00A389] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                      }`}
                  >
                    Yearly
                  </button>
                </div>
              </div>

              {/* Tile 1: Leads Tile */}
              <div
                onClick={() =>
                  navigate(`/gyms/${detailGym._id || detailGym.id}/leads`)
                }
                className="bg-slate-50 hover:bg-teal-50/40 rounded-2xl p-3 border border-slate-200/90 hover:border-[#00A389]/60 cursor-pointer transition-all shadow-2xs group"
                title="Open dedicated leads page for this gym"
              >
                <div className="flex items-center justify-between pb-1 border-b border-slate-200/60">
                  <span className="px-2 py-0.5 rounded-md bg-teal-100 text-[#00A389] text-[10px] font-black uppercase tracking-wider">
                    Leads
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-[#00A389] flex items-center space-x-0.5">
                    <span>{gymFilterType === 'monthly' ? 'This Month' : activeGymFilterPeriodName}</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div className="text-lg font-black text-slate-900">
                    {gymLeadsCount} Leads
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                    {gymConvertedCount} Converted
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-tight">
                  Click to open dedicated Customer Leads list
                </p>
              </div>

              {/* Tile 2: Revenue Tile */}
              <div
                onClick={() => {
                  const el = document.getElementById('facility-analytics');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="bg-slate-50 hover:bg-emerald-50/40 rounded-2xl p-3 border border-slate-200/90 hover:border-emerald-500/60 cursor-pointer transition-all shadow-2xs group"
                title="View facility analytics charts below"
              >
                <div className="flex items-center justify-between pb-1 border-b border-slate-200/60">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase tracking-wider">
                    Revenue
                  </span>
                  <span className="text-[10px] font-bold text-slate-400 group-hover:text-emerald-700 flex items-center space-x-0.5">
                    <span>{gymFilterType === 'monthly' ? 'This Month' : activeGymFilterPeriodName}</span>
                    <ChevronRight className="h-3 w-3" />
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <div className="text-lg font-black text-emerald-700">
                    ₹{gymRevenueBreakdown.total.toLocaleString('en-IN')}
                  </div>
                </div>
                <p className="text-[10px] text-slate-500 mt-1 leading-tight">
                  Click to view performance & revenue charts
                </p>
              </div>
            </div>

            {/* Right Section (3 cols): Gym Photo Thumbnail with Lightbox */}
            <div className="lg:col-span-3 flex justify-center lg:justify-end">
              <div
                className="h-28 w-44 rounded-2xl overflow-hidden border border-slate-200 shadow-xs relative group cursor-pointer"
                onClick={() => setPreviewPhoto(photos[0])}
                title="Click to view photo preview"
              >
                <img
                  src={photos[0]}
                  alt={detailGym.gymName}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform"
                />
                <div className="absolute inset-0 bg-black/25 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <Eye className="h-5 w-5 text-white drop-shadow" />
                </div>
                {photos.length > 1 && (
                  <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-bold backdrop-blur-xs">
                    +{photos.length - 1} photos
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* EMBEDDED FACILITY PERFORMANCE & REVENUE ANALYSIS CHARTS                   */}
        {/* ========================================================================= */}
        <div id="facility-analytics" className="space-y-6 pt-2">
          {/* Section Title & Period Filter Bar (Unboxed) */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center space-x-3">
                <div className="w-1.5 h-6 bg-[#00A389] rounded-full" />
                <h2 className="text-xl font-black text-slate-900 tracking-tight">
                  Facility Performance & Revenue Analysis
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-[#00A389] text-[11px] font-bold border border-teal-200/80">
                  {detailGym.gymName}
                </span>
              </div>
              <div className="flex items-center space-x-2 pl-4.5">
                <p className="text-xs text-slate-500">
                  Live enquiry inflow, conversion dynamics, footfall patterns, and revenue metrics
                </p>
                <span className="text-slate-300 hidden sm:inline">·</span>
                <span className="text-xs text-[#00A389] font-bold hidden sm:inline">
                  {activeGymFilterPeriodName}
                </span>
              </div>
            </div>

            {/* Performance Period Filter Controls */}
            <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
              {/* Filter Pills */}
              <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shadow-2xs">
                <button
                  onClick={() => {
                    setGymFilterType('all');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    gymFilterType === 'all'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  All Time
                </button>
                <button
                  onClick={() => {
                    setGymFilterType('monthly');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    gymFilterType === 'monthly'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => {
                    setGymFilterType('yearly');
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    gymFilterType === 'yearly'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Yearly
                </button>
              </div>

              {/* Monthly Picker Input */}
              {gymFilterType === 'monthly' && (
                <div className="flex items-center space-x-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-500">Month</span>
                  <input
                    type="month"
                    value={selectedGymMonth}
                    onChange={(e) => setSelectedGymMonth(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none cursor-pointer"
                  />
                </div>
              )}

              {/* Yearly Selector Dropdown */}
              {gymFilterType === 'yearly' && (
                <div className="flex items-center space-x-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shadow-2xs">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-500">Year</span>
                  <select
                    value={selectedGymYear}
                    onChange={(e) => setSelectedGymYear(e.target.value)}
                    className="text-xs font-bold text-slate-800 bg-transparent border-none outline-none cursor-pointer pr-1"
                  >
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>
              )}
            </div>
          </div>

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
                      Customer Enquiries & Conversion Trend
                    </h3>
                    <p className="text-xs text-slate-400">
                      Monthly customer leads vs converted paying members for {detailGym.gymName}
                    </p>
                  </div>
                </div>

                {/* Legend */}
                <div className="flex items-center space-x-4 text-xs font-semibold self-start sm:self-auto">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-[#00A389]" />
                    <span className="text-slate-600">Total Enquiries</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-[#10B981]" />
                    <span className="text-slate-600">Converted</span>
                  </div>
                </div>
              </div>

              {/* Chart Canvas */}
              <div className="mt-6 relative pt-4 pb-2">
                {hoveredGymMonthIndex !== null && monthlyGymTrendData[hoveredGymMonthIndex] && (
                  <div className="absolute top-0 right-4 bg-slate-900 text-white px-3.5 py-1.5 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-3.5 pointer-events-none animate-in fade-in">
                    <span className="font-extrabold text-white">{monthlyGymTrendData[hoveredGymMonthIndex].month} 2025</span>
                    <span className="text-teal-300">
                      {monthlyGymTrendData[hoveredGymMonthIndex].leads} Enquiries
                    </span>
                    <span className="text-emerald-400">
                      {monthlyGymTrendData[hoveredGymMonthIndex].converted} Converted ({monthlyGymTrendData[hoveredGymMonthIndex].conversionRate})
                    </span>
                  </div>
                )}

                {/* Gridlines */}
                <div className="absolute inset-x-0 top-10 bottom-10 flex flex-col justify-between pointer-events-none opacity-30">
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                </div>

                {/* Bars */}
                <div className="h-64 w-full flex items-end justify-between gap-3 sm:gap-8 px-4 relative z-0">
                  {monthlyGymTrendData.map((d, i) => {
                    const leadHeight = Math.max(20, Math.round((d.leads / maxGymChartLeads) * 190));
                    const convertedHeight = Math.max(12, Math.round((d.converted / maxGymChartLeads) * 190));
                    const isHovered = hoveredGymMonthIndex === i;
                    const isFilterActiveMonth = gymFilterType === 'monthly' && d.month === currentGymFilterMonthAbbr;

                    return (
                      <div
                        key={d.month}
                        onMouseEnter={() => setHoveredGymMonthIndex(i)}
                        onMouseLeave={() => setHoveredGymMonthIndex(null)}
                        className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                          isHovered ? 'scale-105' : 'opacity-95'
                        }`}
                      >
                        <div className="flex flex-col items-center mb-1.5 space-y-0.5">
                          {isFilterActiveMonth && (
                            <span className="text-[9px] font-black px-1.5 py-0.2 rounded-md bg-[#00A389] text-white shadow-2xs">
                              Selected
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-bold transition-colors ${
                              isHovered || isFilterActiveMonth ? 'text-[#00A389] font-black' : 'text-slate-400 group-hover:text-slate-600'
                            }`}
                          >
                            {d.leads} leads
                          </span>
                        </div>

                        <div className={`w-full max-w-[64px] flex items-end justify-center space-x-1.5 p-1.5 rounded-t-xl border-t border-x h-[200px] transition-all ${
                          isFilterActiveMonth
                            ? 'bg-teal-50/80 border-teal-300 ring-2 ring-[#00A389]/40 shadow-xs'
                            : 'bg-slate-50/70 border-slate-100'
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

                        <span
                          className={`text-xs font-bold mt-2.5 transition-colors ${
                            isHovered || isFilterActiveMonth ? 'text-slate-900 font-black' : 'text-slate-500'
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
                Conversion Rate ({activeGymFilterPeriodName}): <strong className="text-emerald-600 font-bold">{Math.round((gymConvertedCount / Math.max(1, gymLeadsCount)) * 100)}%</strong>
              </span>
              <span className="font-medium text-slate-400">Total Recorded Leads: {gymLeadsCount} ({gymConvertedCount} Converted)</span>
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
                      Monthly Revenue & Gross Earnings
                    </h3>
                    <p className="text-xs text-slate-400">
                      Day pass entries vs recurring memberships revenue for {detailGym.gymName}
                    </p>
                  </div>
                </div>

                {/* Legend */}
                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold self-start sm:self-auto">
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-emerald-500" />
                    <span className="text-slate-600">Memberships</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    <span className="w-3 h-3 rounded-md bg-blue-500" />
                    <span className="text-slate-600">Day Passes</span>
                  </div>
                </div>
              </div>

              {/* Chart Canvas */}
              <div className="mt-6 relative pt-4 pb-2">
                {hoveredGymRevMonthIndex !== null && monthlyGymRevenueData[hoveredGymRevMonthIndex] && (
                  <div className="absolute top-0 right-4 bg-slate-900 text-white px-3.5 py-2 rounded-xl shadow-lg text-[11px] font-bold z-10 flex items-center space-x-3.5 pointer-events-none animate-in fade-in">
                    <span className="font-extrabold text-white">{monthlyGymRevenueData[hoveredGymRevMonthIndex].month} 2025</span>
                    <span className="text-emerald-400">
                      Total: ₹{monthlyGymRevenueData[hoveredGymRevMonthIndex].totalRev.toLocaleString('en-IN')}
                    </span>
                    <span className="text-teal-300">
                      Memberships: ₹{monthlyGymRevenueData[hoveredGymRevMonthIndex].membershipRev.toLocaleString('en-IN')} ({monthlyGymRevenueData[hoveredGymRevMonthIndex].memPercent}%)
                    </span>
                    <span className="text-blue-300">
                      Day Passes: ₹{monthlyGymRevenueData[hoveredGymRevMonthIndex].dayPassRev.toLocaleString('en-IN')} ({monthlyGymRevenueData[hoveredGymRevMonthIndex].passPercent}%)
                    </span>
                  </div>
                )}

                {/* Gridlines */}
                <div className="absolute inset-x-0 top-10 bottom-10 flex flex-col justify-between pointer-events-none opacity-30">
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                  <div className="border-b border-dashed border-slate-300 w-full" />
                </div>

                {/* Stacked Bars */}
                <div className="h-64 w-full flex items-end justify-between gap-3 sm:gap-8 px-4 relative z-0">
                  {monthlyGymRevenueData.map((d, i) => {
                    const totalHeight = Math.max(20, Math.round((d.totalRev / maxGymChartRev) * 190));
                    const memHeight = Math.round((d.membershipRev / maxGymChartRev) * 190);
                    const passHeight = Math.max(6, totalHeight - memHeight);
                    const isHovered = hoveredGymRevMonthIndex === i;
                    const isFilterActiveMonth = gymFilterType === 'monthly' && d.month === currentGymFilterMonthAbbr;

                    return (
                      <div
                        key={d.month}
                        onMouseEnter={() => setHoveredGymRevMonthIndex(i)}
                        onMouseLeave={() => setHoveredGymRevMonthIndex(null)}
                        className={`flex-1 flex flex-col items-center justify-end h-full cursor-pointer group transition-all ${
                          isHovered ? 'scale-105' : 'opacity-95'
                        }`}
                      >
                        <div className="flex flex-col items-center mb-1.5 space-y-0.5">
                          {isFilterActiveMonth && (
                            <span className="text-[9px] font-black px-1.5 py-0.2 rounded-md bg-emerald-600 text-white shadow-2xs">
                              Selected
                            </span>
                          )}
                          <span
                            className={`text-[10px] font-black transition-colors ${
                              isHovered || isFilterActiveMonth ? 'text-emerald-700' : 'text-slate-400 group-hover:text-slate-700'
                            }`}
                          >
                            ₹{(d.totalRev / 1000).toFixed(1)}k
                          </span>
                        </div>

                        <div
                          className={`w-full max-w-[56px] flex flex-col justify-end rounded-t-xl overflow-hidden transition-all shadow-xs ${
                            isFilterActiveMonth ? 'ring-2 ring-emerald-500/80 shadow-md' : ''
                          }`}
                          style={{ height: `${totalHeight}px` }}
                        >
                          <div
                            className="w-full bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-300 group-hover:brightness-110"
                            style={{ height: `${memHeight}px` }}
                            title={`Memberships: ₹${d.membershipRev.toLocaleString('en-IN')}`}
                          />
                          <div
                            className="w-full bg-gradient-to-t from-blue-600 to-blue-400 transition-all duration-300 group-hover:brightness-110"
                            style={{ height: `${passHeight}px` }}
                            title={`Day Passes: ₹${d.dayPassRev.toLocaleString('en-IN')}`}
                          />
                        </div>

                        <span
                          className={`text-xs font-bold mt-2.5 transition-colors ${
                            isHovered || isFilterActiveMonth ? 'text-slate-900 font-black' : 'text-slate-500'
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
                Gross Revenue ({activeGymFilterPeriodName}): <strong className="text-emerald-700 font-black text-sm">₹{gymRevenueBreakdown.total.toLocaleString('en-IN')}</strong>
              </span>
              <span className="font-medium text-slate-400">
                Passes: ₹{gymRevenueBreakdown.dayPass.toLocaleString('en-IN')} ({gymRevenueBreakdown.dayPassPercent}%) · Memberships: ₹{gymRevenueBreakdown.membership.toLocaleString('en-IN')} ({gymRevenueBreakdown.membershipPercent}%)
              </span>
            </div>
          </div>
        </div>

        {/* 2-Column Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Column: Gym Information */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-800 tracking-tight border-b border-slate-100 pb-3">
              Gym Information
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">Address</span>
                <span className="font-bold text-slate-800 text-right max-w-xs">
                  {detailGym.address}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">City</span>
                <span className="font-bold text-slate-800">{detailGym.city}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">Gym Type</span>
                <span className="font-bold text-slate-800">{detailGym.gymType || 'Unisex'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">Entry Fee</span>
                <span className="font-black text-[#00A389] text-sm">
                  ₹{detailGym.dayPassPrice}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">Monthly Fee</span>
                <span className="font-black text-slate-900 text-sm">
                  {detailGym.monthlyMembershipPrice ? `₹${detailGym.monthlyMembershipPrice.toLocaleString('en-IN')}` : 'N/A'}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">3-Month Plan</span>
                <span className="font-black text-teal-700 text-sm">
                  {detailGym.threeMonthMembershipPrice ? `₹${detailGym.threeMonthMembershipPrice.toLocaleString('en-IN')}` : 'N/A'}
                </span>
              </div>
              <div className="py-2">
                <button
                  type="button"
                  onClick={() => setIsPriceHistoryModalOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#00A389] border border-teal-200 text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center justify-center space-x-1.5"
                >
                  <History className="w-3.5 h-3.5 text-[#00A389]" />
                  <span>View Price History & Date Ranges</span>
                </button>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400 font-medium">Opening Hours</span>
                <span className="font-bold text-slate-800">
                  {formattedOpeningHours}
                </span>
              </div>
              <div className="pt-2">
                <span className="text-slate-400 font-medium block mb-1">Description</span>
                <p className="text-slate-600 leading-relaxed font-normal">
                  {detailGym.description || 'No description provided.'}
                </p>
              </div>
              <div className="pt-2 border-t border-slate-50">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-slate-400 font-medium">Gym Rules</span>
                  {!isEditingRules && (
                    <button
                      type="button"
                      onClick={() => {
                        setRulesInput(detailGym.gymRules || '');
                        setIsEditingRules(true);
                      }}
                      className="inline-flex items-center space-x-1 text-[11px] font-bold text-[#00A389] hover:underline cursor-pointer"
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>{detailGym.gymRules?.trim() ? 'Edit' : 'Add'}</span>
                    </button>
                  )}
                </div>
                {isEditingRules ? (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={rulesInput}
                      onChange={(e) => setRulesInput(e.target.value)}
                      placeholder="e.g. Carry clean indoor shoes, wipe equipment after use..."
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white leading-relaxed"
                    />
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => setIsEditingRules(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSavingRules}
                        onClick={async () => {
                          try {
                            setIsSavingRules(true);
                            await handleUpdateGym(
                              detailGym.id || detailGym._id || detailGym.slug,
                              { gymRules: rulesInput.trim() }
                            );
                            toast.success('Gym rules updated.');
                            setIsEditingRules(false);
                          } catch (err: any) {
                            toast.error(err?.message || 'Failed to update gym rules.');
                          } finally {
                            setIsSavingRules(false);
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        {isSavingRules ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : detailGym.gymRules && detailGym.gymRules.trim() ? (
                  <p className="text-slate-600 leading-relaxed font-normal whitespace-pre-line">
                    {detailGym.gymRules}
                  </p>
                ) : (
                  <p className="text-slate-400 italic text-xs">No gym rules added.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Facilities & Holidays */}
          <div className="space-y-6">
            {/* Facilities */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-black text-slate-800 tracking-tight">Facilities</h3>
                <span className="text-xs font-bold text-[#00A389]">
                  {detailGym.facilities?.length || 0} Registered
                </span>
              </div>
              {detailGym.facilities && detailGym.facilities.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {detailGym.facilities.map((fac, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-700 flex items-center space-x-1.5"
                    >
                      <Sparkles className="h-3 w-3 text-[#00A389]" />
                      <span>{fac}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400 font-medium">
                  No facilities registered
                </div>
              )}
            </div>

            {/* Holidays */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-black text-slate-800 tracking-tight">Holidays</h3>
                {gymHolidays.length > 0 && (
                  <span className="text-xs font-bold text-[#00A389]">
                    {gymHolidays.length} Scheduled
                  </span>
                )}
              </div>
              {gymHolidays.length > 0 ? (
                <div className="space-y-2.5 text-xs">
                  {gymHolidays.map((holiday, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between py-2 px-3 bg-slate-50 rounded-xl border border-slate-100"
                    >
                      <div className="flex items-center space-x-3">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-bold text-slate-700">{holiday.date}</span>
                        <span className="text-slate-500 font-medium">{holiday.name}</span>
                      </div>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        {holiday.isClosed ? 'Closed' : 'Special Hours'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-xs text-slate-400 font-medium">
                  No upcoming holidays scheduled
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Gym Location & Interactive Map Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-[#00A389]" />
              <h3 className="text-sm font-black text-slate-800 tracking-tight">
                Gym Location & Interactive Map
              </h3>
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                detailGym.gpsLocation?.latitude && detailGym.gpsLocation?.longitude
                  ? `${detailGym.gpsLocation.latitude},${detailGym.gpsLocation.longitude}`
                  : `${detailGym.gymName} ${detailGym.address} ${detailGym.city}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 text-xs font-bold text-[#00A389] hover:text-[#008f77] hover:underline bg-[#00A389]/10 px-3 py-1.5 rounded-lg transition-colors w-fit"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-medium block mb-1">Full Address</span>
              <span className="font-bold text-slate-800 leading-snug">{detailGym.address}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-medium block mb-1">City / Region</span>
              <span className="font-bold text-slate-800">{detailGym.city}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <span className="text-slate-400 font-medium block mb-1">GPS Coordinates</span>
              <span className="font-mono font-bold text-slate-700 text-[11px]">
                {detailGym.gpsLocation
                  ? `${detailGym.gpsLocation.latitude.toFixed(4)}, ${detailGym.gpsLocation.longitude.toFixed(4)}`
                  : 'Coordinates not provided'}
              </span>
            </div>
          </div>

          {/* Embedded Google Map */}
          <div className="w-full h-72 sm:h-80 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-100 shadow-inner">
            <iframe
              title={`${detailGym.gymName} Location Map`}
              width="100%"
              height="100%"
              loading="lazy"
              className="w-full h-full border-0"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(
                detailGym.gpsLocation?.latitude && detailGym.gpsLocation?.longitude
                  ? `${detailGym.gpsLocation.latitude},${detailGym.gpsLocation.longitude}`
                  : `${detailGym.gymName} ${detailGym.address} ${detailGym.city}`
              )}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            />
          </div>
        </div>

        {/* Bottom Action Bar (SA-005 Bottom Bar) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-500 font-medium">
            Actions for <strong className="text-slate-800">{detailGym.gymName}</strong>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
            {/* Approve Gym Button */}
            {isPending ? (
              <>
                <button
                  onClick={() => handleApprove(detailGym.id || detailGym._id || detailGym.slug)}
                  className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl font-bold text-xs bg-[#00A389] hover:bg-[#008f77] text-white shadow-md shadow-[#00A389]/25 transition-all cursor-pointer flex items-center justify-center space-x-2"
                >
                  <Check className="h-4 w-4" />
                  <span>Approve Gym</span>
                </button>
                <button
                  onClick={() => handleReject(detailGym.id || detailGym._id || detailGym.slug)}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer"
                >
                  Reject Gym
                </button>
              </>
            ) : isLive ? (
              <>
                <div className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 flex items-center space-x-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Gym is Live</span>
                </div>
                <button
                  onClick={() => handleDeactivate(detailGym.id || detailGym._id || detailGym.slug, detailGym.gymName)}
                  className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-600/20 transition-all cursor-pointer"
                >
                  Deactivate Gym
                </button>
              </>
            ) : (
              <button
                onClick={() => handleApprove(detailGym.id || detailGym._id || detailGym.slug)}
                className="flex-1 sm:flex-none px-6 py-2.5 rounded-xl font-bold text-xs bg-[#00A389] hover:bg-[#008f77] text-white shadow-md shadow-[#00A389]/25 transition-all cursor-pointer flex items-center justify-center space-x-2"
              >
                <Check className="h-4 w-4" />
                <span>Reactivate Gym</span>
              </button>
            )}

            {/* More Actions Dropdown */}
            <button
              onClick={() => handleDelete(detailGym)}
              className="px-4 py-2.5 rounded-xl font-bold text-xs border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
            >
              Delete Gym
            </button>
          </div>
        </div>

        {/* Photo Lightbox Preview */}
        {previewPhoto && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
            onClick={() => setPreviewPhoto(null)}
          >
            <div className="relative max-w-4xl max-h-[90vh]">
              <img
                src={previewPhoto}
                alt="Gym Preview"
                className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl"
              />
              <button
                onClick={() => setPreviewPhoto(null)}
                className="absolute top-4 right-4 bg-black/60 text-white rounded-full p-2 hover:bg-black/90 cursor-pointer"
              >
                <XCircle className="h-6 w-6" />
              </button>
            </div>
          </div>
        )}

        {/* Gym Review / Edit Modal */}
        <GymReviewModal
          gym={selectedGymForModal}
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setSelectedGymForModal(null);
          }}
          onApprove={handleApprove}
          onReject={handleReject}
          onUpdateGym={handleUpdateGym}
        />

        {/* Price History & Date Ranges Modal */}
        {isPriceHistoryModalOpen && detailGym && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200 my-auto">
              {/* Header */}
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70 shrink-0">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-2xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center shrink-0">
                    <History className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 tracking-tight">
                      Price History & Tariff Date Ranges
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                      {detailGym.gymName} • Complete record of old and active pricing
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsPriceHistoryModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6 overflow-y-auto">
                {/* Active Prices Overview */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      Day Pass (Current)
                    </span>
                    <span className="text-2xl font-black text-slate-900 mt-1 block">
                      ₹{detailGym.dayPassPrice}
                    </span>
                    <span className="text-[11px] text-[#00A389] font-bold">Active Tariff</span>
                  </div>

                  <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      1 Month (Current)
                    </span>
                    <span className="text-2xl font-black text-slate-900 mt-1 block">
                      {detailGym.monthlyMembershipPrice ? `₹${detailGym.monthlyMembershipPrice.toLocaleString('en-IN')}` : 'N/A'}
                    </span>
                    <span className="text-[11px] text-[#00A389] font-bold">Active Tariff</span>
                  </div>

                  <div className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60">
                    <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                      3 Months (Current)
                    </span>
                    <span className="text-2xl font-black text-teal-700 mt-1 block">
                      {detailGym.threeMonthMembershipPrice ? `₹${detailGym.threeMonthMembershipPrice.toLocaleString('en-IN')}` : 'N/A'}
                    </span>
                    <span className="text-[11px] text-[#00A389] font-bold">Active Tariff</span>
                  </div>
                </div>

                {/* Audit Table */}
                <div className="border border-slate-200/80 rounded-2xl overflow-hidden shadow-2xs">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Chronological Pricing Log
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      Tracks historical price windows used in analytics
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider bg-white">
                          <th className="py-3 px-4">Plan Type</th>
                          <th className="py-3 px-4">Price</th>
                          <th className="py-3 px-4">Date Range (Active Window)</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Changed By</th>
                          <th className="py-3 px-4">Reason / Notes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium">
                        {((detailGym.priceHistory && detailGym.priceHistory.length > 0)
                          ? detailGym.priceHistory
                          : [
                              {
                                planType: 'DAY_PASS' as const,
                                price: detailGym.dayPassPrice,
                                effectiveFrom: detailGym.createdAt || '2025-01-01',
                                effectiveTo: null,
                                changedByRole: 'SYSTEM' as const,
                                changeReason: 'Active base tariff',
                              },
                              ...(detailGym.monthlyMembershipPrice ? [{
                                planType: 'MONTHLY_1' as const,
                                price: detailGym.monthlyMembershipPrice,
                                effectiveFrom: detailGym.createdAt || '2025-01-01',
                                effectiveTo: null,
                                changedByRole: 'SYSTEM' as const,
                                changeReason: 'Active base tariff',
                              }] : []),
                              ...(detailGym.threeMonthMembershipPrice ? [{
                                planType: 'MONTHLY_3' as const,
                                price: detailGym.threeMonthMembershipPrice,
                                effectiveFrom: detailGym.createdAt || '2025-01-01',
                                effectiveTo: null,
                                changedByRole: 'SYSTEM' as const,
                                changeReason: 'Active base tariff',
                              }] : []),
                            ]
                        ).map((record, rIdx) => {
                          const isActive = !record.effectiveTo;
                          const fromDateStr = record.effectiveFrom
                            ? new Date(record.effectiveFrom).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'Launch';
                          const toDateStr = record.effectiveTo
                            ? new Date(record.effectiveTo).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })
                            : 'Present';

                          return (
                            <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3.5 px-4 font-bold text-slate-900">
                                {record.planType === 'DAY_PASS'
                                  ? 'Day Pass'
                                  : record.planType === 'MONTHLY_1'
                                  ? '1 Month Membership'
                                  : record.planType === 'MONTHLY_3'
                                  ? '3 Month Membership'
                                  : record.planType}
                              </td>
                              <td className="py-3.5 px-4 font-black text-slate-900 text-sm">
                                ₹{record.price}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="text-slate-800 font-semibold">
                                  {fromDateStr} &rarr; {toDateStr}
                                </div>
                              </td>
                              <td className="py-3.5 px-4">
                                {isActive ? (
                                  <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                                    <span>Active</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                                    Archived
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4">
                                <span className="font-semibold text-slate-700 capitalize">
                                  {record.changedByRole ? record.changedByRole.toLowerCase() : 'system'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                                {record.changeReason || 'Tariff revision'}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end shrink-0">
                <button
                  onClick={() => setIsPriceHistoryModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
                >
                  Close Price Log
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  // =========================================================================
  // VIEW 2: SA-003 GYMS LIST (/gyms)
  // =========================================================================
  if (isLoading) {
    return <GymsListSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Gyms
          </h1>
        </div>
      </div>

      {/* 1. TOP METRICS BANNER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Gyms */}
        <div
          onClick={() => setStatusFilter('ALL')}
          className={`bg-white border rounded-2xl p-5 shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${statusFilter === 'ALL'
            ? 'border-slate-800 ring-2 ring-slate-800/10'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="h-12 w-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Building2 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 leading-none">
              {isLoading ? '-' : totalGyms}
            </div>
            <p className="text-xs font-bold text-slate-700 mt-1">Total Gyms</p>
          </div>
        </div>

        {/* Pending Approval */}
        <div
          onClick={() => setStatusFilter('PENDING_APPROVAL')}
          className={`bg-white border rounded-2xl p-5 shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${statusFilter === 'PENDING_APPROVAL'
            ? 'border-slate-800 ring-2 ring-slate-800/10'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="h-12 w-12 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
            <Clock className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 leading-none flex items-center space-x-2">
              <span>{isLoading ? '-' : pendingCount}</span>
              {pendingCount > 0 && (
                <span className="text-[10px] uppercase font-extrabold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                  Review
                </span>
              )}
            </div>
            <p className="text-xs font-bold text-slate-700 mt-1">Pending Approval</p>
          </div>
        </div>

        {/* Approved Live */}
        <div
          onClick={() => setStatusFilter('APPROVED')}
          className={`bg-white border rounded-2xl p-5 shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${statusFilter === 'APPROVED'
            ? 'border-emerald-400 ring-2 ring-emerald-400/20 bg-emerald-50/20'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-[#00A389] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 leading-none">
              {isLoading ? '-' : approvedCount}
            </div>
            <p className="text-xs font-bold text-slate-700 mt-1">Approved & Live</p>
          </div>
        </div>

        {/* Inactive / Draft */}
        <div
          onClick={() => setStatusFilter('INACTIVE')}
          className={`bg-white border rounded-2xl p-5 shadow-xs flex items-center space-x-4 cursor-pointer transition-all ${statusFilter === 'INACTIVE'
            ? 'border-slate-400 ring-2 ring-slate-400/20 bg-slate-50/50'
            : 'border-slate-200/80 hover:border-slate-300'
            }`}
        >
          <div className="h-12 w-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
            <PauseCircle className="h-6 w-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 leading-none">
              {isLoading ? '-' : inactiveCount}
            </div>
            <p className="text-xs font-bold text-slate-700 mt-1">Draft / Inactive</p>
          </div>
        </div>
      </div>

      {/* Feedback Alert Banner */}
      {feedbackBanner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center justify-between shadow-xs transition-all ${feedbackBanner.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : feedbackBanner.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-blue-800'
            }`}
        >
          <div className="flex items-center space-x-2">
            {feedbackBanner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedbackBanner.text}</span>
          </div>
          <button
            onClick={() => setFeedbackBanner(null)}
            className="font-bold underline hover:opacity-80 cursor-pointer ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. FILTER TABS & SEARCH CONTROLS */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-4">
        {/* Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${statusFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <span>All Gyms</span>
              <span className="px-1.5 py-0.2 rounded-md bg-white/20 text-[10px]">
                {totalGyms}
              </span>
            </button>

            <button
              onClick={() => setStatusFilter('PENDING_APPROVAL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${statusFilter === 'PENDING_APPROVAL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Pending Review</span>
              {pendingCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-md text-[10px] ${statusFilter === 'PENDING_APPROVAL'
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200/60 text-slate-700'
                  }`}>
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setStatusFilter('APPROVED')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${statusFilter === 'APPROVED'
                ? 'bg-[#00A389] text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Live / Approved</span>
              <span className="px-1.5 py-0.2 rounded-md bg-slate-200/60 text-slate-700 text-[10px]">
                {approvedCount}
              </span>
            </button>

            <button
              onClick={() => setStatusFilter('INACTIVE')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-1.5 ${statusFilter === 'INACTIVE'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
                }`}
            >
              <span>Draft / Inactive</span>
              <span className="px-1.5 py-0.2 rounded-md bg-slate-200/60 text-slate-700 text-[10px]">
                {inactiveCount}
              </span>
            </button>
          </div>

          <button
            onClick={fetchGyms}
            className="flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        {/* Search, Filter & Sort Row */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Left: Search Box and Reset Filter Button */}
          <div className="flex flex-1 flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-2xl">
            {/* Search Box */}
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by gym name, Gym ID (e.g. GN-G-26-00001), city, provider..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
              />
            </div>

            {/* Filter Reset / Trigger Button */}
            <button
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('ALL');
              }}
              title={
                searchQuery || statusFilter !== 'ALL'
                  ? 'Click to reset all active filters'
                  : 'Filter gyms'
              }
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center justify-center space-x-1.5 shrink-0 ${searchQuery || statusFilter !== 'ALL'
                ? 'bg-teal-50 border-teal-300 text-[#00A389] hover:bg-teal-100 shadow-2xs'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Reset</span>
              {(searchQuery || statusFilter !== 'ALL') && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#00A389]" />
              )}
            </button>
          </div>

          {/* Sort & View Toggle */}
          <div className="flex items-center space-x-3 justify-end shrink-0">
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sort gyms"
                className="appearance-none bg-slate-50 border border-slate-200 rounded-xl pl-3.5 pr-8 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#00A389] cursor-pointer"
              >
                <option value="recently">Recently Added</option>
                <option value="price-asc">Day Pass: Low to High</option>
                <option value="price-desc">Day Pass: High to Low</option>
                <option value="name">Gym Name (A-Z)</option>
              </select>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <div className="flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
                  }`}
                title="Table View"
              >
                <ListIcon className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-slate-700'
                  }`}
                title="Grid Cards"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3. GYMS CONTENT (TABLE OR GRID) */}
      {isLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="h-8 w-8 text-[#00A389] animate-spin" />
          <p className="text-xs font-semibold text-slate-500">Loading gyms...</p>
        </div>
      ) : filteredGyms.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center space-y-3">
          <div className="h-12 w-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Gyms Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            No gyms matched your filter selection. Try selecting another tab or clearing search.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setStatusFilter('ALL');
            }}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[700px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-6 py-3.5">Gym & Location</th>
                  <th className="px-6 py-3.5">Provider (Partner)</th>
                  <th className="px-6 py-3.5">Pass Rates</th>
                  <th className="px-6 py-3.5 text-right">Approval Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredGyms.map((gym, idx) => {
                  const isPending =
                    gym.status === 'PENDING_APPROVAL' || gym.status === 'Pending Review';
                  const isApproved = gym.status === 'APPROVED' || gym.status === 'Live';
                  const thumbnail =
                    gym.photos && gym.photos[0]
                      ? gym.photos[0]
                      : 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=400&q=80';

                  const gymTargetId = gym.id || gym._id || gym.slug;
                  const gymDisplayId = formatGymId(gym.gymId, idx);

                  return (
                    <tr
                      key={gymTargetId}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      {/* Gym & Location + Status & Gym Type + Gym ID at bottom */}
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3.5">
                          <img
                            src={thumbnail}
                            alt=""
                            className="h-14 w-14 rounded-xl object-cover shrink-0 border border-slate-200 shadow-2xs"
                          />
                          <div className="min-w-0">
                            {/* Gym Name + Gym Type Badge */}
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => navigate(`/gyms/${gymTargetId}`)}
                                className="font-bold text-slate-900 hover:text-[#00A389] transition-colors text-left line-clamp-1 cursor-pointer text-sm"
                              >
                                {gym.gymName}
                              </button>

                              {/* Gym Type */}
                              <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                                <Layers className="h-2.5 w-2.5 text-slate-400" />
                                <span>{gym.gymType || 'Unisex'}</span>
                              </span>
                            </div>

                            {/* Location */}
                            <div className="flex items-center space-x-1 text-slate-500 text-xs mt-0.5">
                              <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                              <span className="truncate max-w-[280px]">
                                {gym.city} • {gym.address}
                              </span>
                            </div>

                            {/* Bottom: Gym ID & Status Badge */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <div className="inline-flex items-center space-x-1 bg-slate-100 hover:bg-slate-200/80 px-2 py-0.5 rounded-md border border-slate-200/90 transition-colors">
                                <span className="font-mono text-[10px] font-bold text-slate-700 select-all tracking-tight" title={gymDisplayId}>
                                  {gymDisplayId}
                                </span>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    copyToClipboard(gymDisplayId, `table-gym-${gymTargetId}`);
                                  }}
                                  className="text-slate-400 hover:text-teal-600 p-0.5 rounded transition-colors cursor-pointer"
                                  title="Copy Gym ID"
                                >
                                  {copiedKey === `table-gym-${gymTargetId}` ? (
                                    <Check className="w-3 h-3 text-emerald-600" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              </div>

                              {/* Status Badge at the bottom */}
                              {isPending && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                  <span>Pending Review</span>
                                </span>
                              )}
                              {isApproved && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  <span>Live</span>
                                </span>
                              )}
                              {(gym.status === 'REJECTED' || gym.status === 'Deactivated') && (
                                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                                  <span>{gym.status}</span>
                                </span>
                              )}
                              {(gym.status === 'DRAFT' || gym.status === 'Draft') && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  Draft
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Provider */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <button
                          onClick={() => {
                            if (gym.providerId) {
                              navigate(`/providers/${gym.providerId}`);
                            } else {
                              navigate('/providers');
                            }
                          }}
                          className="font-semibold text-slate-800 hover:text-[#00A389] hover:underline cursor-pointer block text-left"
                        >
                          {(gym as any).provider?.name || gym.providerName || 'Partner Provider'}
                        </button>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {(gym as any).provider?.email || gym.providerEmail || gym.phoneNumber}
                        </div>
                      </td>

                      {/* Pass Rates */}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-extrabold text-slate-900">
                          ₹{gym.dayPassPrice}
                          <span className="text-[10px] font-medium text-slate-400 ml-1">/ day</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {gym.monthlyMembershipPrice
                            ? `₹${gym.monthlyMembershipPrice}/mo`
                            : '₹2000/mo'}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-2">
                          {isPending ? (
                            <>
                              {/* Main Review & Approve Button */}
                              <button
                                onClick={() => navigate(`/gyms/${gymTargetId}`)}
                                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs flex items-center space-x-1 cursor-pointer transition-all active:scale-95"
                              >
                                <span>Review & Approve</span>
                              </button>

                              {/* Quick 1-click Approve */}
                              <button
                                onClick={() => handleApprove(gymTargetId)}
                                className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 cursor-pointer transition-colors"
                                title="Quick 1-Click Approve"
                              >
                                <Check className="h-4 w-4 stroke-[2.5]" />
                              </button>

                              {/* Quick Reject */}
                              <button
                                onClick={() => handleReject(gymTargetId)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 cursor-pointer transition-colors"
                                title="Quick Reject"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => navigate(`/gyms/${gymTargetId}`)}
                                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center space-x-1 cursor-pointer transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>View Details</span>
                              </button>
                              <button
                                onClick={() => handleDelete(gym)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                                title="Delete Gym"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>
              Showing {filteredGyms.length} of {gyms.length} gyms
            </span>
            <span>GYMON Platform Administration</span>
          </div>
        </div>
      ) : (
        /* GRID CARDS VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredGyms.map((gym, idx) => {
            const isPending =
              gym.status === 'PENDING_APPROVAL' || gym.status === 'Pending Review';
            const isApproved = gym.status === 'APPROVED' || gym.status === 'Live';
            const thumbnail =
              gym.photos && gym.photos[0]
                ? gym.photos[0]
                : 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=600&q=80';

            const gymTargetId = gym.id || gym._id || gym.slug;
            const gymDisplayId = formatGymId(gym.gymId, idx);

            return (
              <div
                key={gymTargetId}
                className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="relative h-44 w-full bg-slate-900 overflow-hidden">
                    <img
                      src={thumbnail}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

                    <div className="absolute top-3 right-3">
                      {isPending && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-900 text-white shadow-xs">
                          Pending Review
                        </span>
                      )}
                      {isApproved && (
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500 text-white shadow-md">
                          Live & Approved
                        </span>
                      )}
                    </div>

                    <div className="absolute bottom-3 left-3 text-white max-w-[85%]">
                      <div className="flex items-center space-x-1.5 flex-wrap gap-y-1">
                        <span className="text-base font-bold drop-shadow-xs">{gym.gymName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-black/60 text-emerald-300 font-mono font-bold text-[10px] backdrop-blur-xs border border-emerald-400/30">
                          {gymDisplayId}
                        </span>
                      </div>
                      <div className="text-xs text-slate-200 flex items-center space-x-1 drop-shadow-xs mt-0.5">
                        <MapPin className="h-3 w-3" />
                        <span>{gym.city}</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Provider:</span>
                      <button
                        onClick={() => {
                          if (gym.providerId) navigate(`/providers/${gym.providerId}`);
                          else navigate('/providers');
                        }}
                        className="font-bold text-slate-800 hover:text-[#00A389] hover:underline cursor-pointer"
                      >
                        {(gym as any).provider?.name || gym.providerName || 'Partner Provider'}
                      </button>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Day Pass Rate:</span>
                      <span className="font-extrabold text-slate-900 text-sm">
                        ₹{gym.dayPassPrice}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => navigate(`/gyms/${gymTargetId}`)}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5 ${isPending
                        ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                        }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>{isPending ? 'Review & Approve' : 'View Details'}</span>
                    </button>
                    {isPending && (
                      <button
                        onClick={() => handleApprove(gymTargetId)}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        title="1-Click Approve"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. GYM REVIEW & APPROVAL MODAL */}
      <GymReviewModal
        gym={selectedGymForModal}
        isOpen={isReviewModalOpen}
        onClose={() => {
          setIsReviewModalOpen(false);
          setSelectedGymForModal(null);
        }}
        onApprove={handleApprove}
        onReject={handleReject}
        onUpdateGym={handleUpdateGym}
      />

      {/* 5. CONFIRMATION MODAL */}
      {confirmConfig && (
        <ConfirmModal
          isOpen={Boolean(confirmConfig)}
          onClose={() => setConfirmConfig(null)}
          onConfirm={async () => {
            if (!confirmConfig) return;
            try {
              setIsConfirmLoading(true);
              await confirmConfig.action();
              setConfirmConfig(null);
            } finally {
              setIsConfirmLoading(false);
            }
          }}
          title={confirmConfig.title}
          description={confirmConfig.description}
          itemName={confirmConfig.itemName}
          itemType={confirmConfig.itemType}
          confirmText={confirmConfig.confirmText}
          variant={confirmConfig.variant}
          isLoading={isConfirmLoading}
        />
      )}
    </div>
  );
}
