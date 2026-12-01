import {
  initialGyms,
  initialProviders,
  initialLeads,
  initialCustomers,
  initialAdminUsers,
  initialCities,
  initialFacilities,
  initialGymTypes,
  initialCrowdLevels,
  initialBlogCategories,
  initialActivityLogs,
  initialGeneralSettings,
  initialBlogs,
} from '../data/mockData';
import type {
  GymItem,
  ProviderItem,
  LeadItem,
  CustomerItem,
  AdminUserItem,
  DashboardStats,
  GymStatus,
  LeadStatus,
  IPriceHistoryRecord,
  MasterCity,
  MasterFacility,
  MasterGymType,
  MasterCrowdLevel,
  MasterBlogCategory,
  ActivityLogItem,
  GeneralSettings,
  BlogItem,
  BlogListResponse,
  BlogStatus,
  FaqItem,
  FaqListResponse,
  ContactMessageItem,
  ContactListResponse,
  GymOnContactInfo,
} from '../types';
import { API_BASE_URL } from './baseUrl';
import { formatProviderId, formatGymId } from '../utils/idUtils';
import { computeDashboardAnalytics } from '../utils/dashboardAnalytics';
import type { DateFilterValue, DashboardAnalyticsPayload } from '../types/analytics';

// Local in-memory state initialized from mock data and updated on offline actions
let localGyms: GymItem[] = (() => {
  const currentYear = new Date().getFullYear().toString().slice(-2);
  let list: GymItem[] = [];
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_gyms');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  if (!list || list.length === 0) {
    list = [...initialGyms];
  }
  // Ensure every gym has a sequential gymId in GN-G-26-00001 format
  let seq = 1;
  return list.map((g) => {
    if (!g.gymId || !g.gymId.startsWith('GN-G-')) {
      const assigned = `GN-G-${currentYear}-${String(seq).padStart(5, '0')}`;
      seq++;
      return { ...g, gymId: assigned };
    }
    const match = g.gymId.match(/^GN-G-\d{2}-(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= seq) seq = num + 1;
    }
    return g;
  });
})();

let localProviders: ProviderItem[] = (() => {
  const currentYear = new Date().getFullYear().toString().slice(-2);
  let list: ProviderItem[] = [];
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_providers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = [...parsed];
          // Merge newly seeded providers from initialProviders that aren't in localStorage yet
          const existingEmails = new Set(parsed.map((p: any) => p.email?.toLowerCase()));
          const existingIds = new Set(parsed.map((p: any) => (p.id || p._id || p.providerId)?.toLowerCase()));
          for (const initP of initialProviders) {
            if (!existingEmails.has(initP.email?.toLowerCase()) && !existingIds.has(initP.id?.toLowerCase())) {
              list.push(initP);
            }
          }
        }
      } catch {
        // Fallback
      }
    }
  }
  if (!list || list.length === 0) {
    list = [...initialProviders];
  }
  // Normalize legacy GYMON-PROIDXXXXX or assign GNP-26-XXXXX
  let seq = 1;
  const normalized = list.map((p) => {
    let pId = p.providerId;
    if (!pId || pId.startsWith('GYMON-PROID')) {
      const num = pId ? parseInt(pId.replace('GYMON-PROID', ''), 10) : seq;
      const validNum = !isNaN(num) && num > 0 ? num : seq;
      pId = `GNP-${currentYear}-${String(validNum).padStart(5, '0')}`;
      seq = Math.max(seq, validNum + 1);
    } else {
      const match = pId.match(/^GNP-\d{2}-(\d+)$/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num >= seq) seq = num + 1;
      }
    }
    return { ...p, providerId: pId };
  });

  if (typeof window !== 'undefined') {
    localStorage.setItem('gymon_admin_providers', JSON.stringify(normalized));
  }
  return normalized;
})();

let localLeads: LeadItem[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_leads');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialLeads];
})();

let localCustomers: CustomerItem[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_customers');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialCustomers];
})();
let localAdmins: AdminUserItem[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_users');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((a: any) => ({
            ...a,
            role:
              a.email === 'admin@gymon.in' || a.role === 'super_admin' || a.role === 'Super Admin'
                ? 'super_admin'
                : 'sub_admin',
          }));
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialAdminUsers];
})();
let localCities: MasterCity[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_cities');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialCities];
})();

let localFacilities: MasterFacility[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_facilities');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialFacilities];
})();

let localGymTypes: MasterGymType[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_gym_types');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialGymTypes];
})();

let localCrowdLevels: MasterCrowdLevel[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_crowd_levels');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialCrowdLevels];
})();
let localBlogCategories: MasterBlogCategory[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_blog_categories');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialBlogCategories];
})();
let localActivityLogs: ActivityLogItem[] = [...initialActivityLogs];
let localGeneralSettings: GeneralSettings = { ...initialGeneralSettings };
let localBlogs: BlogItem[] = (() => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('gymon_admin_blogs');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialBlogs];
})();

function persistLocalState() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem('gymon_admin_gyms', JSON.stringify(localGyms));
    localStorage.setItem('gymon_admin_providers', JSON.stringify(localProviders));
    localStorage.setItem('gymon_admin_leads', JSON.stringify(localLeads));
    localStorage.setItem('gymon_admin_customers', JSON.stringify(localCustomers));
    localStorage.setItem('gymon_admin_users', JSON.stringify(localAdmins));
    localStorage.setItem('gymon_admin_blogs', JSON.stringify(localBlogs));
    localStorage.setItem('gymon_admin_cities', JSON.stringify(localCities));
    localStorage.setItem('gymon_admin_facilities', JSON.stringify(localFacilities));
    localStorage.setItem('gymon_admin_gym_types', JSON.stringify(localGymTypes));
    localStorage.setItem('gymon_admin_crowd_levels', JSON.stringify(localCrowdLevels));
    localStorage.setItem('gymon_admin_blog_categories', JSON.stringify(localBlogCategories));
  } catch (err) {
    console.warn('Failed to persist to localStorage:', err);
  }
}

async function request<T>(
  endpoint: string,
  options?: RequestInit,
  offlineFallback?: () => T
): Promise<T> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders,
        ...(options?.headers || {}),
      },
    });

    clearTimeout(timeoutId);

    if (res.ok) {
      const json = await res.json();
      return json.data !== undefined ? json.data : json;
    }
  } catch (err) {
    // Network or server offline
  }

  if (offlineFallback) {
    return offlineFallback();
  }

  throw new Error('Service unavailable');
}

export const adminApi = {
  // ==================== DASHBOARD ====================
  getDashboardStats: async (): Promise<DashboardStats> => {
    const res: any = await request<any>(
      '/admin/dashboard/stats',
      { method: 'GET' },
      () => {
        const liveGyms = localGyms.filter(
          (g) => g.status === 'APPROVED' || g.status === 'Live'
        ).length;
        const pendingGyms = localGyms.filter(
          (g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review'
        ).length;
        const draftGyms = localGyms.filter(
          (g) => g.status === 'DRAFT' || g.status === 'Draft'
        ).length;

        return {
          totalProviders: localProviders.length || 125,
          providersDelta: '+6 this week',
          totalGyms: localGyms.length || 210,
          liveGyms: liveGyms || 195,
          draftGyms: draftGyms || 15,
          todaysLeads: localLeads.length || 42,
          leadsDelta: '+12 vs yesterday',
          pendingApprovals: pendingGyms,
          recentProviders: localProviders.slice(0, 5),
          recentLeads: localLeads.slice(0, 5),
          gyms: {
            total: localGyms.length,
            approved: liveGyms,
            pending: pendingGyms,
            rejected: localGyms.filter((g) => g.status === 'REJECTED').length,
            draft: draftGyms,
          },
          providers: {
            total: localProviders.length,
            active: localProviders.filter((p) => p.isActive).length,
          },
          leads: {
            total: localLeads.length,
            new: localLeads.filter((l) => l.status === 'New' || l.status === 'NEW').length,
          },
          recentPendingGyms: localGyms.filter(
            (g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review'
          ),
        };
      }
    );

    const gymsTotal = res?.gyms?.total ?? res?.totalGyms ?? 0;
    const gymsApproved = res?.gyms?.approved ?? res?.liveGyms ?? 0;
    const gymsPending = res?.gyms?.pending ?? res?.pendingApprovals ?? 0;
    const gymsDraft = res?.gyms?.draft ?? res?.draftGyms ?? 0;
    const gymsRejected = res?.gyms?.rejected ?? 0;

    const provTotal = res?.providers?.total ?? res?.totalProviders ?? 0;
    const provActive = res?.providers?.active ?? 0;

    const leadsTotal = res?.leads?.total ?? res?.todaysLeads ?? 0;
    const leadsNew = res?.leads?.new ?? 0;

    return {
      totalProviders: provTotal,
      providersDelta: res?.providersDelta || '',
      totalGyms: gymsTotal,
      liveGyms: gymsApproved,
      draftGyms: gymsDraft,
      todaysLeads: leadsTotal,
      leadsDelta: res?.leadsDelta || '',
      pendingApprovals: gymsPending,
      recentProviders: res?.recentProviders || [],
      recentLeads: res?.recentLeads || [],
      gyms: {
        total: gymsTotal,
        approved: gymsApproved,
        pending: gymsPending,
        rejected: gymsRejected,
        draft: gymsDraft,
      },
      providers: {
        total: provTotal,
        active: provActive,
      },
      leads: {
        total: leadsTotal,
        new: leadsNew,
      },
      recentPendingGyms: res?.recentPendingGyms || localGyms.filter((g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review'),
    };
  },

  getDashboardAnalytics: async (
    filter?: DateFilterValue,
    locationMetric: string = 'gyms'
  ): Promise<DashboardAnalyticsPayload> => {
    const f: DateFilterValue = filter || { range: 'all' };
    const query = new URLSearchParams();
    query.set('range', f.range);
    if (f.startDate) query.set('startDate', f.startDate);
    if (f.endDate) query.set('endDate', f.endDate);
    if (locationMetric) query.set('locationMetric', locationMetric);

    const res: any = await request<any>(
      `/admin/dashboard/analytics?${query.toString()}`,
      { method: 'GET' },
      () => {
        return computeDashboardAnalytics(localGyms, localProviders, localLeads, f, locationMetric);
      }
    );

    if (res?.success && res.data) {
      return res.data;
    }
    if (res?.gyms && res?.revenue) {
      return res;
    }

    return computeDashboardAnalytics(localGyms, localProviders, localLeads, f, locationMetric);
  },

  // ==================== GYMS ====================
  getGyms: async (params?: {
    status?: string;
    search?: string;
    providerId?: string;
  }): Promise<{
    gyms: GymItem[];
    pendingCount: number;
    approvedCount: number;
    total: number;
  }> => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);
    if (params?.providerId) query.set('providerId', params.providerId);

    const res: any = await request(
      `/admin/gyms?${query.toString()}`,
      { method: 'GET' },
      () => {
        let list = [...localGyms];

        if (params?.status && params.status !== 'ALL') {
          if (params.status === 'PENDING_APPROVAL') {
            list = list.filter((g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review');
          } else if (params.status === 'APPROVED' || params.status === 'LIVE') {
            list = list.filter((g) => g.status === 'APPROVED' || g.status === 'Live');
          } else if (params.status === 'DRAFT') {
            list = list.filter((g) => g.status === 'DRAFT' || g.status === 'Draft');
          } else if (params.status === 'INACTIVE' || params.status === 'REJECTED') {
            list = list.filter((g) => g.status === 'REJECTED' || g.status === 'Deactivated' || !g.isActive);
          }
        }

        if (params?.search && params.search.trim()) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (g) =>
              g.gymName.toLowerCase().includes(q) ||
              g.city.toLowerCase().includes(q) ||
              g.address.toLowerCase().includes(q) ||
              (g.providerName && g.providerName.toLowerCase().includes(q))
          );
        }

        const pendingCount = localGyms.filter(
          (g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review'
        ).length;
        const approvedCount = localGyms.filter((g) => g.status === 'APPROVED' || g.status === 'Live').length;

        return {
          gyms: list,
          pendingCount,
          approvedCount,
          total: list.length,
        };
      }
    );

    const rawList: any[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.gyms)
        ? res.gyms
        : Array.isArray(res?.data)
          ? res.data
          : [];

    const gymsList: GymItem[] = rawList.map((g: any, index: number) => {
      const mappedGymId = formatGymId(g.gymId, index);
      const mappedProvId = g.provider?.providerId
        ? formatProviderId(g.provider.providerId)
        : (g.providerId ? formatProviderId(g.providerId) : undefined);

      return {
        ...g,
        id: g.id || g._id?.toString() || g._id,
        gymId: mappedGymId,
        providerId: mappedProvId || g.providerId,
      };
    });

    return {
      gyms: gymsList,
      pendingCount: res?.pendingCount ?? gymsList.filter((g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review').length,
      approvedCount: res?.approvedCount ?? gymsList.filter((g) => g.status === 'APPROVED' || g.status === 'Live').length,
      total: res?.total ?? gymsList.length,
    };
  },

  getGymById: async (id: string): Promise<GymItem> => {
    const gym = await request<GymItem>(`/admin/gyms/${id}`, { method: 'GET' }, () => {
      const g = localGyms.find((item) => item.id === id || item._id === id || item.slug === id || item.gymId === id);
      if (g) return g;
      throw new Error('Gym not found');
    });

    return {
      ...gym,
      id: gym.id || gym._id?.toString() || gym._id || id,
      gymId: formatGymId(gym.gymId),
      providerId: gym.providerId ? formatProviderId(gym.providerId) : undefined,
    };
  },

  approveGym: async (id: string): Promise<GymItem> => {
    return request<GymItem>(
      `/admin/gyms/${id}/approve`,
      { method: 'PATCH' },
      () => {
        const index = localGyms.findIndex(
          (g) => g.id === id || g._id === id || g.slug === id
        );
        if (index !== -1) {
          const updated: GymItem = {
            ...localGyms[index]!,
            status: 'APPROVED',
            isApproved: true,
            isActive: true,
            updatedAt: 'Just now',
          };
          localGyms[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Gym not found');
      }
    );
  },

  rejectGym: async (id: string, reason?: string): Promise<GymItem> => {
    return request<GymItem>(
      `/admin/gyms/${id}/reject`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reason }),
      },
      () => {
        const index = localGyms.findIndex(
          (g) => g.id === id || g._id === id || g.slug === id
        );
        if (index !== -1) {
          const updated: GymItem = {
            ...localGyms[index]!,
            status: 'REJECTED',
            isApproved: false,
            updatedAt: 'Just now',
          };
          localGyms[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Gym not found');
      }
    );
  },

  updateGymStatus: async (
    id: string,
    status?: GymStatus,
    isActive?: boolean
  ): Promise<GymItem> => {
    return request<GymItem>(
      `/admin/gyms/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, isActive }),
      },
      () => {
        const index = localGyms.findIndex(
          (g) => g.id === id || g._id === id || g.slug === id
        );
        if (index !== -1) {
          const updated: GymItem = {
            ...localGyms[index]!,
            ...(status ? { status, isApproved: status === 'APPROVED' } : {}),
            ...(isActive !== undefined ? { isActive } : {}),
            updatedAt: 'Just now',
          };
          localGyms[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Gym not found');
      }
    );
  },

  updateGym: async (id: string, payload: Partial<GymItem>): Promise<GymItem> => {
    return request<GymItem>(
      `/admin/gyms/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      () => {
        const index = localGyms.findIndex(
          (g) => g.id === id || g._id === id || g.slug === id
        );
        if (index !== -1) {
          const currentGym = localGyms[index]!;
          // If price changed in mock, also update priceHistory
          const history = [...(currentGym.priceHistory || [])];
          const nowStr = new Date().toISOString();

          if (payload.dayPassPrice !== undefined && payload.dayPassPrice !== currentGym.dayPassPrice) {
            history.forEach(h => { if (h.planType === 'DAY_PASS' && !h.effectiveTo) h.effectiveTo = nowStr; });
            history.unshift({
              planType: 'DAY_PASS',
              price: payload.dayPassPrice,
              effectiveFrom: nowStr,
              effectiveTo: null,
              changedByRole: 'ADMIN',
              changeReason: 'Admin tariff update',
            });
          }

          if (payload.monthlyMembershipPrice !== undefined && payload.monthlyMembershipPrice !== currentGym.monthlyMembershipPrice) {
            history.forEach(h => { if (h.planType === 'MONTHLY_1' && !h.effectiveTo) h.effectiveTo = nowStr; });
            history.unshift({
              planType: 'MONTHLY_1',
              price: payload.monthlyMembershipPrice,
              effectiveFrom: nowStr,
              effectiveTo: null,
              changedByRole: 'ADMIN',
              changeReason: 'Admin tariff update',
            });
          }

          const updated: GymItem = {
            ...currentGym,
            ...payload,
            priceHistory: history,
            updatedAt: 'Just now',
          };
          localGyms[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Gym not found');
      }
    );
  },

  getGymPriceHistory: async (id: string): Promise<{
    gymId: string;
    gymName: string;
    currentPrices: {
      dayPassPrice: number;
      monthlyMembershipPrice?: number;
      threeMonthMembershipPrice?: number;
    };
    history: IPriceHistoryRecord[];
  }> => {
    return request(
      `/admin/gyms/${id}/price-history`,
      { method: 'GET' },
      () => {
        const gym = localGyms.find((g) => g.id === id || g._id === id || g.slug === id);
        if (!gym) throw new Error('Gym not found');

        const history: IPriceHistoryRecord[] = (gym.priceHistory && gym.priceHistory.length > 0)
          ? gym.priceHistory
          : [
            {
              planType: 'DAY_PASS',
              price: gym.dayPassPrice,
              effectiveFrom: '2025-01-01T00:00:00.000Z',
              effectiveTo: null,
              changedByRole: 'SYSTEM',
              changeReason: 'Initial baseline tariff',
            },
            {
              planType: 'MONTHLY_1',
              price: gym.monthlyMembershipPrice || 2000,
              effectiveFrom: '2025-01-01T00:00:00.000Z',
              effectiveTo: null,
              changedByRole: 'SYSTEM',
              changeReason: 'Initial baseline tariff',
            },
            {
              planType: 'MONTHLY_3',
              price: gym.threeMonthMembershipPrice || 5400,
              effectiveFrom: '2025-01-01T00:00:00.000Z',
              effectiveTo: null,
              changedByRole: 'SYSTEM',
              changeReason: 'Initial baseline tariff',
            },
          ];

        return {
          gymId: gym.id || gym._id || '',
          gymName: gym.gymName,
          currentPrices: {
            dayPassPrice: gym.dayPassPrice,
            monthlyMembershipPrice: gym.monthlyMembershipPrice,
            threeMonthMembershipPrice: gym.threeMonthMembershipPrice,
          },
          history,
        };
      }
    );
  },

  createGym: async (data: Partial<GymItem>): Promise<GymItem> => {
    const created: any = await request<GymItem>(
      '/admin/gyms',
      {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          status: data.status || 'Live',
          isApproved: data.isApproved ?? true,
          isActive: data.isActive ?? true,
        }),
      },
      () => {
        const hexTimestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
        const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const mongoId = `${hexTimestamp}${randomHex}`;

        // Compute sequential Gym ID in GN-G-26-00001 format (GN - G - Year - serial no)
        const currentYear = new Date().getFullYear().toString().slice(-2);
        let maxGymSeq = 0;
        localGyms.forEach((g) => {
          if (g.gymId) {
            const match = g.gymId.match(/^(?:GN-G|GNG)-(\d{2})-(\d+)$/);
            if (match) {
              const num = parseInt(match[2], 10);
              if (!isNaN(num) && num > maxGymSeq) maxGymSeq = num;
            }
          }
        });
        const nextGymSeq = Math.max(maxGymSeq + 1, 1);
        const assignedGymId = data.gymId || `GN-G-${currentYear}-${String(nextGymSeq).padStart(5, '0')}`;

        const newGym: GymItem = {
          id: mongoId,
          _id: mongoId,
          gymId: assignedGymId,
          gymName: data.gymName || 'New Facility',
          slug: (data.gymName || 'new-facility').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          address: data.address || '',
          city: data.city || 'Kochi',
          phoneNumber: data.phoneNumber || '',
          gymType: data.gymType || 'Unisex',
          dayPassPrice: data.dayPassPrice || 150,
          monthlyMembershipPrice: data.monthlyMembershipPrice || 2000,
          description: data.description ? String(data.description).trim() : '',
          gymRules: data.gymRules ? String(data.gymRules).trim() : '',
          status: data.status || 'Live',
          isApproved: data.isApproved ?? true,
          isActive: data.isActive ?? true,
          providerId: data.providerId,
          providerName: data.providerName || 'Provider',
          providerEmail: data.providerEmail,
          providerPhone: data.providerPhone,
          submittedOn: 'Just now',
          approvedOn: 'Just now',
          photos: data.photos || [
            'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1200&q=80',
          ],
          facilities: data.facilities || ['Parking', 'Locker', 'Shower', 'Wi-Fi', 'Cardio'],
        };
        localGyms.unshift(newGym);
        persistLocalState();
        return newGym;
      }
    );

    return {
      ...created,
      id: created.id || created._id?.toString() || created._id || '',
      gymId: formatGymId(created.gymId),
      providerId: created.providerId ? formatProviderId(created.providerId) : undefined,
    };
  },

  deleteGym: async (id: string): Promise<void> => {
    return request<void>(
      `/admin/gyms/${id}`,
      { method: 'DELETE' },
      () => {
        localGyms = localGyms.filter(
          (g) => g.id !== id && g._id !== id && g.slug !== id
        );
        persistLocalState();
      }
    );
  },

  // ==================== PROVIDERS ====================
  getProviders: async (params?: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ providers: ProviderItem[]; total: number; totalPages: number; page: number; limit: number }> => {
    const shouldPaginate = params?.page !== undefined || params?.limit !== undefined;
    const page = params?.page && params.page > 0 ? params.page : 1;
    const limit = params?.limit && params.limit > 0 ? params.limit : (shouldPaginate ? 10 : 1000);

    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);
    if (params?.page) query.set('page', String(page));
    if (params?.limit) query.set('limit', String(limit));

    const res: any = await request(
      `/admin/providers?${query.toString()}`,
      { method: 'GET' },
      () => {
        let list = [...localProviders];

        if (params?.status && params.status !== 'All' && params.status !== 'ALL') {
          if (params.status === 'Active' || params.status === 'ACTIVE') {
            list = list.filter((p) => p.isActive !== false && p.status !== 'Blocked' && p.status !== 'Suspended');
          }
          if (params.status === 'Blocked' || params.status === 'INACTIVE' || params.status === 'Suspended') {
            list = list.filter((p) => p.isActive === false || p.status === 'Blocked' || p.status === 'Suspended');
          }
        }

        if (params?.search && params.search.trim()) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.email.toLowerCase().includes(q) ||
              p.phone.includes(q) ||
              (p.providerId && p.providerId.toLowerCase().includes(q)) ||
              (p.businessName && p.businessName.toLowerCase().includes(q)) ||
              (p.id && p.id.toLowerCase().includes(q)) ||
              (p._id && p._id.toLowerCase().includes(q))
          );
        }

        const total = list.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const paginatedList = shouldPaginate
          ? list.slice((page - 1) * limit, page * limit)
          : list;

        return {
          providers: paginatedList,
          total,
          totalPages,
          page,
          limit,
        };
      }
    );

    const rawList: any[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.providers)
        ? res.providers
        : Array.isArray(res?.data)
          ? res.data
          : [];

    // Apply filtering (status, search) across server providers
    let filtered = rawList;
    if (params?.status && params.status !== 'All' && params.status !== 'ALL') {
      if (params.status === 'Active' || params.status === 'ACTIVE') {
        filtered = filtered.filter((p) => p.isActive !== false && p.status !== 'Blocked' && p.status !== 'Suspended');
      }
      if (params.status === 'Blocked' || params.status === 'INACTIVE' || params.status === 'Suspended') {
        filtered = filtered.filter((p) => p.isActive === false || p.status === 'Blocked' || p.status === 'Suspended');
      }
    }

    if (params?.search && params.search.trim()) {
      const q = params.search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.name?.toLowerCase().includes(q) ||
          p.email?.toLowerCase().includes(q) ||
          p.phone?.includes(q) ||
          (p.providerId && p.providerId.toLowerCase().includes(q)) ||
          (p.businessName && p.businessName.toLowerCase().includes(q)) ||
          (p.id && p.id.toLowerCase().includes(q)) ||
          (p._id && p._id.toLowerCase().includes(q))
      );
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginated = shouldPaginate
      ? filtered.slice((page - 1) * limit, page * limit)
      : filtered;

    const provList: ProviderItem[] = paginated.map((p, idx) => {
      const isAct = p.isActive !== false;
      const globalIndex = shouldPaginate ? (page - 1) * limit + idx : idx;
      return {
        ...p,
        id: p.id || p._id?.toString() || p._id,
        providerId: formatProviderId(p.providerId, globalIndex),
        isActive: isAct,
        status: p.status || (isAct ? 'Active' : 'Blocked'),
        createdAt: p.createdAt || p.registeredOn || p.joinedAt,
        registeredOn: p.registeredOn || p.createdAt,
      };
    });

    return {
      providers: provList,
      total,
      totalPages,
      page,
      limit,
    };
  },

  getProviderById: async (
    id: string
  ): Promise<ProviderItem & { gyms: GymItem[] }> => {
    const res: any = await request<ProviderItem & { gyms: GymItem[] }>(
      `/admin/providers/${id}`,
      { method: 'GET' },
      () => {
        const provider = localProviders.find(
          (p) => p.id === id || p._id === id || p.providerId === id
        );
        if (!provider) throw new Error('Provider not found');

        const gyms = localGyms.filter(
          (g) =>
            g.providerId === id ||
            g.providerId === provider.providerId ||
            (g as any).provider?.id === id ||
            (g as any).provider?._id === id ||
            (g as any).provider?.providerId === provider.providerId ||
            g.providerName === provider.name
        );

        return {
          ...provider,
          gyms,
        };
      }
    );

    const isAct = res?.isActive !== false;
    return {
      ...(res || {}),
      id: res?.id || res?._id?.toString() || id,
      providerId: formatProviderId(res?.providerId),
      isActive: isAct,
      status: res?.status || (isAct ? 'Active' : 'Blocked'),
      registeredOn: res?.registeredOn || res?.createdAt,
      gyms: Array.isArray(res?.gyms)
        ? res.gyms.map((g: any, idx: number) => ({
            ...g,
            id: g.id || g._id?.toString() || g._id,
            gymId: formatGymId(g.gymId, idx),
            providerId: formatProviderId(g.providerId || res?.providerId),
          }))
        : [],
    };
  },

  createProvider: async (data: {
    name: string;
    email: string;
    phone: string;
    password?: string;
  }): Promise<ProviderItem> => {
    let created: any = null;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/providers`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify(data),
      });
      clearTimeout(timeoutId);

      const json = await res.json().catch(() => null);
      if (res.ok) {
        created = json?.data || json;
      } else if (res.status >= 400 && res.status < 500) {
        throw new Error(json?.message || 'Failed to create provider');
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError' && err?.message && !err.message.includes('fetch')) {
        throw err;
      }
    }

    if (!created) {
      // Offline fallback
      const duplicateLocal = localProviders.find(
        (p) => p.email.toLowerCase() === data.email.trim().toLowerCase()
      );
      if (duplicateLocal) {
        throw new Error('A provider with this email address already exists');
      }

      const hexTimestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
      const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      const mongoId = `${hexTimestamp}${randomHex}`;

      const currentYear = new Date().getFullYear().toString().slice(-2);
      let maxSeq = 0;
      localProviders.forEach((p) => {
        if (p.providerId) {
          const match = p.providerId.match(/^(?:GNP|GN-P)-(\d{2})-(\d+)$/);
          if (match) {
            const num = parseInt(match[2], 10);
            if (!isNaN(num) && num > maxSeq) maxSeq = num;
          } else if (p.providerId.startsWith('GYMON-PROID')) {
            const num = parseInt(p.providerId.replace('GYMON-PROID', ''), 10);
            if (!isNaN(num) && num > maxSeq) maxSeq = num;
          }
        }
      });
      const nextSeq = Math.max(maxSeq + 1, 1);
      const assignedProviderId = `GNP-${currentYear}-${String(nextSeq).padStart(5, '0')}`;

      created = {
        id: mongoId,
        _id: mongoId,
        providerId: assignedProviderId,
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: 'provider',
        status: 'Active',
        isActive: true,
        gymsCount: 0,
        approvedGymsCount: 0,
        pendingGymsCount: 0,
        subProvidersCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      localProviders = [created, ...localProviders];
      persistLocalState();
    }

    return {
      ...created,
      id: created.id || created._id?.toString() || created._id || '',
      status: created.status || (created.isActive !== false ? 'Active' : 'Blocked'),
      gymsCount: created.gymsCount ?? 0,
      approvedGymsCount: created.approvedGymsCount ?? 0,
      pendingGymsCount: created.pendingGymsCount ?? 0,
      subProvidersCount: created.subProvidersCount ?? 0,
      providerId: formatProviderId(created.providerId),
    };
  },

  updateProvider: async (
    id: string,
    data: Partial<ProviderItem>
  ): Promise<ProviderItem> => {
    // Disallow mutating providerId
    delete (data as any).providerId;
    const res: any = await request<ProviderItem>(
      `/admin/providers/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
      () => {
        const index = localProviders.findIndex(
          (p) => p.id === id || p._id === id
        );
        if (index !== -1) {
          const updated = {
            ...localProviders[index]!,
            ...data,
            updatedAt: 'Just now',
          };
          localProviders[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Provider not found');
      }
    );

    // Synchronize local fallback cache
    const index = localProviders.findIndex((p) => p.id === id || p._id === id);
    if (index !== -1) {
      localProviders[index] = {
        ...localProviders[index]!,
        ...data,
        status: data.isActive === false ? 'Blocked' : data.isActive === true ? 'Active' : localProviders[index]!.status,
      };
      persistLocalState();
    }

    const isAct = (res?.isActive ?? data.isActive) !== false;
    return {
      ...(res || {}),
      id: res?.id || res?._id?.toString() || id,
      isActive: isAct,
      status: res?.status || data.status || (isAct ? 'Active' : 'Blocked'),
    };
  },

  deleteProvider: async (id: string): Promise<void> => {
    return request<void>(
      `/admin/providers/${id}`,
      { method: 'DELETE' },
      () => {
        localProviders = localProviders.filter(
          (p) => p.id !== id && p._id !== id
        );
        persistLocalState();
      }
    );
  },

  // ==================== LEADS ====================
  getLeads: async (params?: {
    status?: string;
    search?: string;
  }): Promise<{ leads: LeadItem[]; total: number }> => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);

    const res: any = await request(
      `/admin/leads?${query.toString()}`,
      { method: 'GET' },
      () => {
        let list = [...localLeads];
        if (params?.status && params.status !== 'ALL') {
          list = list.filter((l) => l.status === params.status);
        }
        if (params?.search && params.search.trim()) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (l) =>
              l.customerName.toLowerCase().includes(q) ||
              l.customerPhone.includes(q) ||
              (l.customerEmail && l.customerEmail.toLowerCase().includes(q)) ||
              (l.gymName && l.gymName.toLowerCase().includes(q))
          );
        }
        return {
          leads: list,
          total: list.length,
        };
      }
    );

    const rawList: any[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.leads)
        ? res.leads
        : Array.isArray(res?.data)
          ? res.data
          : [];

    const effectiveList = rawList;

    const leadsList: LeadItem[] = effectiveList.map((l: any) => {
      const created = l.createdAt ? new Date(l.createdAt) : null;
      const visitDate =
        l.visitDate ||
        (created
          ? created.toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            })
          : 'Today');
      const time =
        l.time ||
        (created
          ? created.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })
          : '10:00 AM');

      // Standardize status
      let statusStr = l.status || 'New';
      if (typeof statusStr === 'string') {
        const sLower = statusStr.toLowerCase();
        if (sLower === 'new') statusStr = 'New';
        else if (sLower === 'contacted') statusStr = 'Contacted';
        else if (sLower === 'closed') statusStr = 'Closed';
        else if (sLower === 'viewed') statusStr = 'Viewed';
      }

      return {
        ...l,
        id: l.id || l._id?.toString() || l._id,
        gymName: l.gymName || l.gym?.gymName || 'Gym Partner',
        gymCity: l.gymCity || l.gym?.city || 'Kochi',
        providerName: l.providerName || l.provider?.name || 'Partner Provider',
        customerPhone: l.customerPhone || l.phone || '',
        customerName: l.customerName || l.name || 'Customer',
        originalPhone: l.originalPhone || l.customerPhone || l.phone || '',
        editedPhone: l.editedPhone || '',
        isPhoneEdited: Boolean(l.isPhoneEdited),
        phoneEditedAt: l.phoneEditedAt || null,
        visitDate,
        time,
        status: statusStr,
      };
    });

    return {
      leads: leadsList,
      total: res?.total ?? leadsList.length,
    };
  },

  updateLeadStatus: async (id: string, status: LeadStatus): Promise<LeadItem> => {
    return request<LeadItem>(
      `/admin/leads/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      () => {
        const index = localLeads.findIndex((l) => l.id === id || l._id === id);
        if (index !== -1) {
          const updated = { ...localLeads[index]!, status };
          localLeads[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Lead not found');
      }
    );
  },

  updateLeadPhone: async (
    id: string,
    newPhone: string,
    editedBy: string = 'provider'
  ): Promise<LeadItem> => {
    return request<LeadItem>(
      `/admin/leads/${id}/phone`,
      {
        method: 'PATCH',
        body: JSON.stringify({ phone: newPhone, editedBy }),
      },
      () => {
        const index = localLeads.findIndex((l) => l.id === id || l._id === id);
        if (index !== -1) {
          const lead = localLeads[index]!;
          const original = lead.originalPhone || lead.customerPhone;
          const updated: LeadItem = {
            ...lead,
            originalPhone: original,
            customerPhone: newPhone,
            editedPhone: newPhone,
            isPhoneEdited: true,
            phoneEditedBy: editedBy,
            phoneEditedAt: new Date().toLocaleString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }),
          };
          localLeads[index] = updated;
          persistLocalState();
          return updated;
        }
        throw new Error('Lead not found');
      }
    );
  },

  // ==================== CUSTOMERS ====================
  getCustomers: async (): Promise<CustomerItem[]> => {
    return localCustomers;
  },

  updateCustomerPhone: async (
    id: string,
    newPhone: string,
    editedBy: string = 'provider'
  ): Promise<CustomerItem> => {
    const idx = localCustomers.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Customer not found');
    const cust = localCustomers[idx];
    const original = cust.originalPhone || cust.phone;
    const updated: CustomerItem = {
      ...cust,
      originalPhone: original,
      phone: newPhone,
      editedPhone: newPhone,
      isPhoneEdited: true,
      phoneEditedBy: editedBy,
      phoneEditedAt: new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    localCustomers[idx] = updated;
    persistLocalState();
    return updated;
  },

  // ==================== ADMINS ====================
  getAdminUsers: async (): Promise<AdminUserItem[]> => {
    const normalizeAdminRole = (a: any): 'super_admin' | 'sub_admin' =>
      a?.role === 'super_admin' || a?.role === 'Super Admin' || a?.adminRole === 'Super Admin' || a?.email === 'admin@gymon.in'
        ? 'super_admin'
        : 'sub_admin';

    const mapAdminItem = (a: any): AdminUserItem => ({
      id: a.id || a._id,
      name: a.name,
      email: a.email,
      phone: a.phone || '+91 98765 43210',
      role: normalizeAdminRole(a),
      status: a.status || (a.isActive !== false ? 'Active' : 'Inactive'),
      lastActive: a.lastActive || 'Active Today',
      createdAt: a.createdAt || '10 Jul 2025',
    });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/admins`, {
        method: 'GET',
        credentials: 'include',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });
      clearTimeout(timeoutId);

      if (res.ok) {
        const json = await res.json();
        const list = Array.isArray(json) ? json : json?.data || json?.admins || [];
        return list.map(mapAdminItem);
      }
      return [...localAdmins];
    } catch {
      return [...localAdmins];
    }
  },

  seedAdminUsers: async (): Promise<AdminUserItem[]> => {
    localAdmins = [...initialAdminUsers];
    persistLocalState();
    return [...localAdmins];
  },

  createAdminUser: async (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: 'super_admin' | 'sub_admin';
  }): Promise<AdminUserItem> => {
    const payload = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      password: data.password,
      role: data.role === 'super_admin' ? 'super_admin' : 'sub_admin',
    };

    let shouldThrowError = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/admins`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify(payload),
      });
      clearTimeout(timeoutId);

      const json = await res.json().catch(() => null);
      if (res.ok) {
        const created = json?.data || json;
        return {
          id: created.id || created._id,
          name: created.name || data.name,
          email: created.email || data.email,
          phone: created.phone || data.phone,
          role: created.role === 'super_admin' ? 'super_admin' : 'sub_admin',
          status: created.status || (created.isActive !== false ? 'Active' : 'Inactive'),
          lastActive: created.lastActive || 'Just added',
          createdAt: created.createdAt || 'Just now',
        };
      }

      if (res.status >= 400 && res.status < 500) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Failed to create admin user');
      }
      if (res.status >= 500) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Server error while creating admin user');
      }
    } catch (err: any) {
      if (shouldThrowError) {
        throw err;
      }
      // Network offline or timeout: fall through to local fallback
    }

    const duplicateLocal = localAdmins.find(
      (a) => a.email.toLowerCase() === data.email.trim().toLowerCase()
    );
    if (duplicateLocal) {
      throw new Error('User with this email already exists');
    }

    const newAdmin: AdminUserItem = {
      id: `ADM-${Date.now()}`,
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: payload.role === 'super_admin' ? 'super_admin' : 'sub_admin',
      status: 'Active',
      lastActive: 'Active Now',
      createdAt: 'Just now',
    };
    localAdmins = [newAdmin, ...localAdmins];
    persistLocalState();
    return { ...newAdmin };
  },

  updateAdminUser: async (
    id: string,
    data: Partial<AdminUserItem> & { password?: string }
  ): Promise<AdminUserItem> => {
    const isMockId = id.startsWith('adm-') || id.startsWith('ADM-');
    if (!isMockId) {
      let shouldThrowError = false;
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 6000);
        const token =
          localStorage.getItem('gymon_admin_token') ||
          localStorage.getItem('admin_access_token');
        const authHeaders: Record<string, string> = token
          ? { Authorization: `Bearer ${token}` }
          : {};

        const res = await fetch(`${API_BASE_URL}/admin/admins/${id}`, {
          method: 'PATCH',
          credentials: 'include',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...authHeaders,
          },
          body: JSON.stringify(data),
        });
        clearTimeout(timeoutId);

        const json = await res.json().catch(() => null);
        if (res.ok) {
          const updated = json?.data || json;
          return {
            id: updated.id || updated._id || id,
            name: updated.name,
            email: updated.email,
            phone: updated.phone || '+91 98765 43210',
            role: updated.role === 'super_admin' || updated.email === 'admin@gymon.in' ? 'super_admin' : 'sub_admin',
            status: updated.status || (updated.isActive !== false ? 'Active' : 'Inactive'),
            lastActive: updated.lastActive || 'Updated just now',
            createdAt: updated.createdAt,
          };
        }
        if (res.status >= 400 && res.status < 500) {
          shouldThrowError = true;
          throw new Error(json?.message || 'Failed to update admin user');
        }
      } catch (err: any) {
        if (shouldThrowError) {
          throw err;
        }
      }
    }

    const idx = localAdmins.findIndex((a) => a.id === id || a._id === id);
    if (idx !== -1) {
      const { password: _pwd, ...rest } = data;
      localAdmins[idx] = { ...localAdmins[idx], ...rest };
      persistLocalState();
      return { ...localAdmins[idx] };
    }
    throw new Error('Admin not found');
  },

  updateAdminStatus: async (id: string, status: 'Active' | 'Inactive'): Promise<AdminUserItem> => {
    const isMockId = id.startsWith('adm-') || id.startsWith('ADM-');
    if (!isMockId) {
      try {
        const res = await request<any>(
          `/admin/admins/${id}/status`,
          {
            method: 'PATCH',
            body: JSON.stringify({ status, isActive: status === 'Active' }),
          }
        );
        if (res) {
          return {
            id: res.id || res._id || id,
            name: res.name,
            email: res.email,
            phone: res.phone || '+91 98765 43210',
            role: res.role === 'super_admin' ? 'super_admin' : 'sub_admin',
            status: res.status || (res.isActive !== false ? 'Active' : 'Inactive'),
            lastActive: res.lastActive || 'Updated just now',
            createdAt: res.createdAt,
          };
        }
      } catch {
        // Fallback below if local
      }
    }

    const idx = localAdmins.findIndex((a) => a.id === id || a._id === id);
    if (idx !== -1) {
      localAdmins[idx] = { ...localAdmins[idx], status };
      persistLocalState();
      return { ...localAdmins[idx] };
    }
    throw new Error('Admin not found');
  },

  deleteAdminUser: async (id: string): Promise<void> => {
    const isMockId = id.startsWith('adm-') || id.startsWith('ADM-');
    if (!isMockId) {
      try {
        await request(`/admin/admins/${id}`, { method: 'DELETE' });
        return;
      } catch {
        // Fall through to local removal if offline
      }
    }
    localAdmins = localAdmins.filter((a) => a.id !== id && a._id !== id);
    persistLocalState();
  },

  // ==================== PROVIDER ACTIONS ====================
  approveProvider: async (id: string): Promise<ProviderItem> => {
    return adminApi.updateProvider(id, { isActive: true, status: 'Active' });
  },

  blockProvider: async (id: string, reason?: string): Promise<ProviderItem> => {
    return adminApi.updateProvider(id, {
      isActive: false,
      status: 'Blocked',
      blockReason: reason || 'Blocked by administrator',
      blockedAt: new Date().toISOString(),
    });
  },

  unblockProvider: async (id: string): Promise<ProviderItem> => {
    return adminApi.updateProvider(id, {
      isActive: true,
      status: 'Active',
      blockReason: '',
      blockedAt: '',
    });
  },

  suspendProvider: async (id: string): Promise<ProviderItem> => {
    return adminApi.updateProvider(id, { isActive: false, status: 'Blocked' });
  },

  reactivateProvider: async (id: string): Promise<ProviderItem> => {
    return adminApi.updateProvider(id, { isActive: true, status: 'Active' });
  },

  // ==================== MASTER DATA ====================
  getCities: async (): Promise<MasterCity[]> => {
    return [...localCities];
  },

  createCity: async (name: string): Promise<MasterCity> => {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const newCity: MasterCity = {
      id: `city-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      status: 'Active',
      createdOn: formattedDate,
    };
    localCities.push(newCity);
    persistLocalState();
    return { ...newCity };
  },

  updateCity: async (id: string, updates: Partial<MasterCity>): Promise<MasterCity> => {
    const idx = localCities.findIndex((c) => c.id === id);
    if (idx !== -1) {
      localCities[idx] = { ...localCities[idx], ...updates };
      persistLocalState();
      return { ...localCities[idx] };
    }
    throw new Error('City not found');
  },

  deleteCity: async (id: string): Promise<void> => {
    localCities = localCities.filter((c) => c.id !== id);
    persistLocalState();
  },

  getFacilities: async (): Promise<MasterFacility[]> => {
    return [...localFacilities];
  },

  createFacility: async (name: string): Promise<MasterFacility> => {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const newFac: MasterFacility = {
      id: `fac-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      status: 'Active',
      createdOn: formattedDate,
    };
    localFacilities.push(newFac);
    persistLocalState();
    return { ...newFac };
  },

  updateFacility: async (id: string, updates: Partial<MasterFacility>): Promise<MasterFacility> => {
    const idx = localFacilities.findIndex((f) => f.id === id);
    if (idx !== -1) {
      localFacilities[idx] = { ...localFacilities[idx], ...updates };
      persistLocalState();
      return { ...localFacilities[idx] };
    }
    throw new Error('Facility not found');
  },

  deleteFacility: async (id: string): Promise<void> => {
    localFacilities = localFacilities.filter((f) => f.id !== id);
    persistLocalState();
  },

  getGymTypes: async (): Promise<MasterGymType[]> => {
    return [...localGymTypes];
  },

  createGymType: async (name: string): Promise<MasterGymType> => {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const newType: MasterGymType = {
      id: `gt-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      status: 'Active',
      createdOn: formattedDate,
    };
    localGymTypes.push(newType);
    persistLocalState();
    return { ...newType };
  },

  updateGymType: async (id: string, updates: Partial<MasterGymType>): Promise<MasterGymType> => {
    const idx = localGymTypes.findIndex((t) => t.id === id);
    if (idx !== -1) {
      localGymTypes[idx] = { ...localGymTypes[idx], ...updates };
      persistLocalState();
      return { ...localGymTypes[idx] };
    }
    throw new Error('Gym type not found');
  },

  deleteGymType: async (id: string): Promise<void> => {
    localGymTypes = localGymTypes.filter((t) => t.id !== id);
    persistLocalState();
  },

  getCrowdLevels: async (): Promise<MasterCrowdLevel[]> => {
    return [...localCrowdLevels];
  },

  createCrowdLevel: async (name: string): Promise<MasterCrowdLevel> => {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const newLevel: MasterCrowdLevel = {
      id: `cl-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      status: 'Active',
      createdOn: formattedDate,
    };
    localCrowdLevels.push(newLevel);
    persistLocalState();
    return { ...newLevel };
  },

  updateCrowdLevel: async (id: string, updates: Partial<MasterCrowdLevel>): Promise<MasterCrowdLevel> => {
    const idx = localCrowdLevels.findIndex((l) => l.id === id);
    if (idx !== -1) {
      localCrowdLevels[idx] = { ...localCrowdLevels[idx], ...updates };
      persistLocalState();
      return { ...localCrowdLevels[idx] };
    }
    throw new Error('Crowd level not found');
  },

  deleteCrowdLevel: async (id: string): Promise<void> => {
    localCrowdLevels = localCrowdLevels.filter((cl) => cl.id !== id);
    persistLocalState();
  },

  getBlogCategories: async (): Promise<MasterBlogCategory[]> => {
    return [...localBlogCategories];
  },

  createBlogCategory: async (name: string): Promise<MasterBlogCategory> => {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const newCategory: MasterBlogCategory = {
      id: `bc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      status: 'Active',
      createdOn: formattedDate,
    };
    localBlogCategories.push(newCategory);
    persistLocalState();
    return { ...newCategory };
  },

  updateBlogCategory: async (id: string, updates: Partial<MasterBlogCategory>): Promise<MasterBlogCategory> => {
    const idx = localBlogCategories.findIndex((bc) => bc.id === id);
    if (idx !== -1) {
      localBlogCategories[idx] = { ...localBlogCategories[idx], ...updates };
      persistLocalState();
      return { ...localBlogCategories[idx] };
    }
    throw new Error('Blog category not found');
  },

  deleteBlogCategory: async (id: string): Promise<void> => {
    localBlogCategories = localBlogCategories.filter((bc) => bc.id !== id);
    persistLocalState();
  },

  // ==================== ACTIVITY LOGS ====================
  getActivityLogs: async (): Promise<ActivityLogItem[]> => {
    return localActivityLogs;
  },

  addActivityLog: (action: string, details: string, admin: string = 'Admin') => {
    localActivityLogs.unshift({
      id: `act-${Date.now()}`,
      dateTime: 'Today, Just now',
      admin,
      action,
      details,
    });
  },

  // ==================== SETTINGS ====================
  getGeneralSettings: async (): Promise<GeneralSettings> => {
    return localGeneralSettings;
  },

  updateGeneralSettings: async (settings: Partial<GeneralSettings>): Promise<GeneralSettings> => {
    localGeneralSettings = { ...localGeneralSettings, ...settings };
    return localGeneralSettings;
  },

  // ==================== BLOG MANAGEMENT ====================

  getBlogs: async (params?: {
    search?: string;
    category?: string;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<BlogListResponse> => {
    const page = params?.page || 1;
    const limit = params?.limit || 10;
    const search = (params?.search || '').trim();
    const category = (params?.category || '').trim();
    const status = (params?.status || '').trim();

    const queryParts: string[] = [`page=${page}`, `limit=${limit}`];
    if (search) queryParts.push(`search=${encodeURIComponent(search)}`);
    if (category && category !== 'All') queryParts.push(`category=${encodeURIComponent(category)}`);
    if (status && status !== 'All') queryParts.push(`status=${encodeURIComponent(status)}`);
    const qs = queryParts.join('&');

    return request<BlogListResponse>(
      `/admin/blogs?${qs}`,
      { method: 'GET' },
      () => {
        let filtered = [...localBlogs];
        if (status && status !== 'All') {
          filtered = filtered.filter((b) => b.status === status.toLowerCase());
        }
        if (category && category !== 'All') {
          filtered = filtered.filter((b) => b.category === category);
        }
        if (search) {
          const s = search.toLowerCase();
          filtered = filtered.filter(
            (b) =>
              b.title.toLowerCase().includes(s) ||
              b.excerpt.toLowerCase().includes(s) ||
              b.author.toLowerCase().includes(s) ||
              b.slug.toLowerCase().includes(s)
          );
        }

        const total = filtered.length;
        const totalPages = Math.ceil(total / limit) || 1;
        const start = (page - 1) * limit;
        const pageItems = filtered.slice(start, start + limit);

        const publishedCount = localBlogs.filter((b) => b.status === 'published').length;
        const draftCount = localBlogs.filter((b) => b.status === 'draft').length;

        return {
          blogs: pageItems,
          pagination: {
            page,
            limit,
            total,
            totalPages,
          },
          counts: {
            total: localBlogs.length,
            published: publishedCount,
            draft: draftCount,
          },
        };
      }
    );
  },

  getBlogById: async (id: string): Promise<BlogItem> => {
    return request<BlogItem>(
      `/admin/blogs/${id}`,
      { method: 'GET' },
      () => {
        const item = localBlogs.find((b) => b.id === id || b._id === id);
        if (item) return item;
        throw new Error('Blog article not found');
      }
    );
  },

  createBlog: async (data: Partial<BlogItem>): Promise<BlogItem> => {
    return request<BlogItem>(
      '/admin/blogs',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      () => {
        const id = `blog-${Date.now()}`;
        const cleanSlug =
          (data.slug || data.title || 'new-blog')
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');

        const newBlog: BlogItem = {
          id,
          _id: id,
          title: data.title || 'Untitled Blog',
          slug: cleanSlug,
          excerpt: data.excerpt || '',
          content: data.content || '',
          featuredImage: data.featuredImage || '',
          featuredImageAlt: data.featuredImageAlt || data.title || '',
          category: data.category || 'Fitness & Wellness',
          author: data.author || 'GYM ON Editorial',
          seo: data.seo || {
            metaTitle: data.title || '',
            metaDescription: data.excerpt || '',
            focusKeyword: '',
            canonicalUrl: '',
            ogTitle: data.title || '',
            ogDescription: data.excerpt || '',
            ogImage: data.featuredImage || '',
          },
          status: data.status || 'draft',
          publishedAt: data.status === 'published' ? new Date().toISOString() : null,
          readingTimeMinutes: Math.max(1, Math.ceil((data.content || '').split(/\s+/).length / 200)),
          views: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

        localBlogs.unshift(newBlog);
        persistLocalState();
        return newBlog;
      }
    );
  },

  updateBlog: async (id: string, data: Partial<BlogItem>): Promise<BlogItem> => {
    return request<BlogItem>(
      `/admin/blogs/${id}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
      () => {
        const idx = localBlogs.findIndex((b) => b.id === id || b._id === id);
        if (idx === -1) throw new Error('Blog not found');

        const existing = localBlogs[idx];
        const isNowPublished = data.status === 'published';

        const updated: BlogItem = {
          ...existing,
          ...data,
          updatedAt: new Date().toISOString(),
          publishedAt:
            data.status !== undefined
              ? isNowPublished
                ? existing.publishedAt || new Date().toISOString()
                : null
              : existing.publishedAt,
        };

        localBlogs[idx] = updated;
        persistLocalState();
        return updated;
      }
    );
  },

  updateBlogStatus: async (id: string, status: BlogStatus): Promise<BlogItem> => {
    return request<BlogItem>(
      `/admin/blogs/${id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      () => {
        const idx = localBlogs.findIndex((b) => b.id === id || b._id === id);
        if (idx === -1) throw new Error('Blog not found');

        const existing = localBlogs[idx];
        const updated: BlogItem = {
          ...existing,
          status,
          publishedAt: status === 'published' ? existing.publishedAt || new Date().toISOString() : null,
          updatedAt: new Date().toISOString(),
        };

        localBlogs[idx] = updated;
        persistLocalState();
        return updated;
      }
    );
  },

  deleteBlog: async (id: string): Promise<void> => {
    return request<void>(
      `/admin/blogs/${id}`,
      { method: 'DELETE' },
      () => {
        localBlogs = localBlogs.filter((b) => b.id !== id && b._id !== id);
        persistLocalState();
      }
    );
  },

  uploadBlogImage: async (file: File): Promise<string> => {
    try {
      const formData = new FormData();
      formData.append('image', file);

      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/blogs/upload-image`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: formData,
      });

      if (res.ok) {
        const json = await res.json();
        if (json.url) return json.url;
      }
    } catch {
      // fallback to client-side data URL
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  },

  // ==================== FAQ MANAGEMENT ====================
  getFaqs: async (params?: {
    search?: string;
    status?: 'all' | 'active' | 'inactive';
    page?: number;
    limit?: number;
  }): Promise<FaqListResponse> => {
    const page = params?.page && params.page > 0 ? params.page : 1;
    const limit = params?.limit && params.limit > 0 ? params.limit : 10;

    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    qs.set('page', String(page));
    qs.set('limit', String(limit));

    const res: any = await request<any>(
      `/admin/faqs?${qs.toString()}`,
      { method: 'GET' },
      () => {
        const saved = localStorage.getItem('gymon_admin_faqs');
        const list: FaqItem[] = saved ? JSON.parse(saved) : [];
        const activeCount = list.filter((f) => f.isActive).length;
        const inactiveCount = list.length - activeCount;

        let filtered = [...list];
        if (params?.status === 'active') filtered = filtered.filter((f) => f.isActive);
        else if (params?.status === 'inactive') filtered = filtered.filter((f) => !f.isActive);
        if (params?.search?.trim()) {
          const s = params.search.toLowerCase().trim();
          filtered = filtered.filter(
            (f) => f.question.toLowerCase().includes(s) || f.answer.toLowerCase().includes(s)
          );
        }

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const paginated = filtered.slice((page - 1) * limit, page * limit);

        return {
          faqs: paginated,
          pagination: { page, limit, total, totalPages },
          counts: { total: list.length, active: activeCount, inactive: inactiveCount },
        };
      }
    );

    const rawList = Array.isArray(res) ? res : res?.faqs || [];
    const faqs: FaqItem[] = rawList.map((f: any) => ({
      ...f,
      id: f.id || f._id,
      isActive: f.isActive !== false,
    }));

    return {
      faqs,
      pagination: res?.pagination || {
        page,
        limit,
        total: faqs.length,
        totalPages: Math.max(1, Math.ceil(faqs.length / limit)),
      },
      counts: res?.counts || {
        total: faqs.length,
        active: faqs.filter((f) => f.isActive).length,
        inactive: faqs.filter((f) => !f.isActive).length,
      },
    };
  },

  createFaq: async (data: { question: string; answer: string; isActive: boolean }): Promise<FaqItem> => {
    let shouldThrowError = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/faqs`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(data),
      });
      clearTimeout(timeoutId);

      const json = await res.json().catch(() => null);
      if (res.ok) {
        const created = json?.data || json;
        return { ...created, id: created.id || created._id, isActive: created.isActive !== false };
      }
      if (res.status >= 400 && res.status < 600) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Failed to create FAQ');
      }
    } catch (err: any) {
      if (shouldThrowError) throw err;
    }

    const saved = localStorage.getItem('gymon_admin_faqs');
    const list: FaqItem[] = saved ? JSON.parse(saved) : [];
    const newFaq: FaqItem = {
      id: `faq-${Date.now()}`,
      question: data.question,
      answer: data.answer,
      isActive: data.isActive,
      createdAt: new Date().toISOString(),
    };
    const next = [newFaq, ...list];
    localStorage.setItem('gymon_admin_faqs', JSON.stringify(next));
    return newFaq;
  },

  updateFaq: async (
    id: string,
    data: Partial<{ question: string; answer: string; isActive: boolean }>
  ): Promise<FaqItem> => {
    let shouldThrowError = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/faqs/${id}`, {
        method: 'PUT',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(data),
      });
      clearTimeout(timeoutId);

      const json = await res.json().catch(() => null);
      if (res.ok) {
        const updated = json?.data || json;
        return { ...updated, id: updated.id || updated._id || id, isActive: updated.isActive !== false };
      }
      if (res.status >= 400 && res.status < 600) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Failed to update FAQ');
      }
    } catch (err: any) {
      if (shouldThrowError) throw err;
    }

    const saved = localStorage.getItem('gymon_admin_faqs');
    const list: FaqItem[] = saved ? JSON.parse(saved) : [];
    const idx = list.findIndex((f) => f.id === id || f._id === id);
    if (idx === -1) throw new Error('FAQ not found');
    const updated = { ...list[idx], ...data, updatedAt: new Date().toISOString() };
    list[idx] = updated;
    localStorage.setItem('gymon_admin_faqs', JSON.stringify(list));
    return updated;
  },

  toggleFaqStatus: async (id: string, isActive: boolean): Promise<FaqItem> => {
    let shouldThrowError = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/faqs/${id}/status`, {
        method: 'PATCH',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ isActive }),
      });
      clearTimeout(timeoutId);

      const json = await res.json().catch(() => null);
      if (res.ok) {
        const updated = json?.data || json;
        return { ...updated, id: updated.id || updated._id || id, isActive: updated.isActive !== false };
      }
      if (res.status >= 400 && res.status < 600) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Failed to update FAQ status');
      }
    } catch (err: any) {
      if (shouldThrowError) throw err;
    }

    const saved = localStorage.getItem('gymon_admin_faqs');
    const list: FaqItem[] = saved ? JSON.parse(saved) : [];
    const idx = list.findIndex((f) => f.id === id || f._id === id);
    if (idx === -1) throw new Error('FAQ not found');
    list[idx] = { ...list[idx], isActive };
    localStorage.setItem('gymon_admin_faqs', JSON.stringify(list));
    return list[idx];
  },

  deleteFaq: async (id: string): Promise<void> => {
    let shouldThrowError = false;
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);
      const token =
        localStorage.getItem('gymon_admin_token') ||
        localStorage.getItem('admin_access_token');
      const authHeaders: Record<string, string> = token
        ? { Authorization: `Bearer ${token}` }
        : {};

      const res = await fetch(`${API_BASE_URL}/admin/faqs/${id}`, {
        method: 'DELETE',
        credentials: 'include',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', ...authHeaders },
      });
      clearTimeout(timeoutId);

      if (res.ok) return;
      const json = await res.json().catch(() => null);
      if (res.status >= 400 && res.status < 600) {
        shouldThrowError = true;
        throw new Error(json?.message || 'Failed to delete FAQ');
      }
    } catch (err: any) {
      if (shouldThrowError) throw err;
    }

    const saved = localStorage.getItem('gymon_admin_faqs');
    const list: FaqItem[] = saved ? JSON.parse(saved) : [];
    const next = list.filter((f) => f.id !== id && f._id !== id);
    localStorage.setItem('gymon_admin_faqs', JSON.stringify(next));
  },

  // ==================== CONTACTS & SUPPORT INFO ====================
  getContacts: async (params?: {
    search?: string;
    status?: 'all' | 'pending' | 'resolved';
    page?: number;
    limit?: number;
  }): Promise<ContactListResponse> => {
    const page = params?.page && params.page > 0 ? params.page : 1;
    const limit = params?.limit && params.limit > 0 ? params.limit : 10;

    const qs = new URLSearchParams();
    if (params?.search) qs.set('search', params.search);
    if (params?.status) qs.set('status', params.status);
    qs.set('page', String(page));
    qs.set('limit', String(limit));

    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}/admin/contacts?${qs.toString()}`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to load contact messages');
    }

    const payload = json?.data || json || {};
    const rawList = Array.isArray(payload.contacts) ? payload.contacts : [];
    const contacts: ContactMessageItem[] = rawList.map((c: any) => ({
      ...c,
      id: c.id || c._id,
      isResolved: Boolean(c.isResolved),
    }));

    return {
      contacts,
      pagination: payload.pagination || {
        page,
        limit,
        total: contacts.length,
        totalPages: Math.max(1, Math.ceil(contacts.length / limit)),
      },
      counts: payload.counts || {
        total: contacts.length,
        pending: contacts.filter((c) => !c.isResolved).length,
        resolved: contacts.filter((c) => c.isResolved).length,
      },
    };
  },

  resolveContact: async (id: string, isResolved: boolean): Promise<ContactMessageItem> => {
    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}/admin/contacts/${id}/resolve`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({ isResolved }),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to update contact status');
    }

    const updated = json?.data || json;
    return {
      ...updated,
      id: updated.id || updated._id || id,
      isResolved: Boolean(updated.isResolved),
    };
  },

  deleteContact: async (id: string): Promise<void> => {
    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}/admin/contacts/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to delete contact message');
    }
  },

  getContactInfo: async (): Promise<GymOnContactInfo> => {
    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}/admin/contact-info`, {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to load GYM ON contact details');
    }

    const info = json?.data || json;
    return {
      id: info.id || info._id,
      email: info.email || '',
      phone: info.phone || '',
      location: info.location || '',
      updatedAt: info.updatedAt,
    };
  },

  updateContactInfo: async (data: {
    email: string;
    phone: string;
    location: string;
  }): Promise<GymOnContactInfo> => {
    const token =
      localStorage.getItem('gymon_admin_token') ||
      localStorage.getItem('admin_access_token');
    const authHeaders: Record<string, string> = token
      ? { Authorization: `Bearer ${token}` }
      : {};

    const res = await fetch(`${API_BASE_URL}/admin/contact-info`, {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify(data),
    });

    const json = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(json?.message || 'Failed to update GYM ON contact details');
    }

    const info = json?.data || json;
    return {
      id: info.id || info._id,
      email: info.email || data.email,
      phone: info.phone || data.phone,
      location: info.location || data.location,
      updatedAt: info.updatedAt,
    };
  },
};
