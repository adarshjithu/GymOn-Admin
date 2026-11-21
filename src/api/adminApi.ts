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
  ActivityLogItem,
  GeneralSettings,
  BlogItem,
  BlogListResponse,
  BlogStatus,
} from '../types';
import { API_BASE_URL } from './baseUrl';

// Local in-memory state initialized from mock data and updated on offline actions
let localGyms: GymItem[] = (() => {
  const saved = localStorage.getItem('gymon_admin_gyms');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // Fallback
    }
  }
  return [...initialGyms];
})();

let localProviders: ProviderItem[] = (() => {
  const saved = localStorage.getItem('gymon_admin_providers');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // Fallback
    }
  }
  return [...initialProviders];
})();

let localLeads: LeadItem[] = (() => {
  const saved = localStorage.getItem('gymon_admin_leads');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {
      // Fallback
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
            role: a.email === 'admin@gymon.in' || a.role === 'Super Admin' ? 'Super Admin' : 'Sub Admin',
          }));
        }
      } catch {
        // Fallback
      }
    }
  }
  return [...initialAdminUsers];
})();
let localCities: MasterCity[] = [...initialCities];
let localFacilities: MasterFacility[] = [...initialFacilities];
let localGymTypes: MasterGymType[] = [...initialGymTypes];
let localCrowdLevels: MasterCrowdLevel[] = [...initialCrowdLevels];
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
  localStorage.setItem('gymon_admin_gyms', JSON.stringify(localGyms));
  localStorage.setItem('gymon_admin_providers', JSON.stringify(localProviders));
  localStorage.setItem('gymon_admin_leads', JSON.stringify(localLeads));
  localStorage.setItem('gymon_admin_customers', JSON.stringify(localCustomers));
  localStorage.setItem('gymon_admin_users', JSON.stringify(localAdmins));
  localStorage.setItem('gymon_admin_blogs', JSON.stringify(localBlogs));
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

    const gymsTotal = res?.gyms?.total ?? res?.totalGyms ?? 210;
    const gymsApproved = res?.gyms?.approved ?? res?.liveGyms ?? 195;
    const gymsPending = res?.gyms?.pending ?? res?.pendingApprovals ?? 0;
    const gymsDraft = res?.gyms?.draft ?? res?.draftGyms ?? 15;
    const gymsRejected = res?.gyms?.rejected ?? 0;

    const provTotal = res?.providers?.total ?? res?.totalProviders ?? 125;
    const provActive = res?.providers?.active ?? 120;

    const leadsTotal = res?.leads?.total ?? res?.todaysLeads ?? 42;
    const leadsNew = res?.leads?.new ?? 12;

    return {
      totalProviders: provTotal,
      providersDelta: res?.providersDelta || '+6 this week',
      totalGyms: gymsTotal,
      liveGyms: gymsApproved,
      draftGyms: gymsDraft,
      todaysLeads: leadsTotal,
      leadsDelta: res?.leadsDelta || '+12 vs yesterday',
      pendingApprovals: gymsPending,
      recentProviders: res?.recentProviders || localProviders.slice(0, 5),
      recentLeads: res?.recentLeads || localLeads.slice(0, 5),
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

    const gymsList: GymItem[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.gyms)
        ? res.gyms
        : Array.isArray(res?.data)
          ? res.data
          : [];

    return {
      gyms: gymsList,
      pendingCount: res?.pendingCount ?? gymsList.filter((g) => g.status === 'PENDING_APPROVAL' || g.status === 'Pending Review').length,
      approvedCount: res?.approvedCount ?? gymsList.filter((g) => g.status === 'APPROVED' || g.status === 'Live').length,
      total: res?.total ?? gymsList.length,
    };
  },

  getGymById: async (id: string): Promise<GymItem> => {
    return request<GymItem>(`/admin/gyms/${id}`, { method: 'GET' }, () => {
      const gym = localGyms.find((g) => g.id === id || g._id === id || g.slug === id);
      if (gym) return gym;
      throw new Error('Gym not found');
    });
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
    return request<GymItem>(
      '/admin/gyms',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      () => {
        const hexTimestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
        const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const mongoId = `${hexTimestamp}${randomHex}`;

        const newGym: GymItem = {
          id: mongoId,
          _id: mongoId,
          gymName: data.gymName || 'New Facility',
          slug: (data.gymName || 'new-facility').toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          address: data.address || '',
          city: data.city || 'Kochi',
          phoneNumber: data.phoneNumber || '',
          gymType: data.gymType || 'Unisex',
          dayPassPrice: data.dayPassPrice || 150,
          monthlyMembershipPrice: data.monthlyMembershipPrice || 2000,
          status: 'Live',
          isApproved: true,
          isActive: true,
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
  }): Promise<{ providers: ProviderItem[]; total: number }> => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.status) query.set('status', params.status);

    const res: any = await request(
      `/admin/providers?${query.toString()}`,
      { method: 'GET' },
      () => {
        let list = [...localProviders];

        if (params?.status && params.status !== 'ALL') {
          if (params.status === 'ACTIVE') list = list.filter((p) => p.isActive);
          if (params.status === 'INACTIVE') list = list.filter((p) => !p.isActive);
        }

        if (params?.search && params.search.trim()) {
          const q = params.search.toLowerCase().trim();
          list = list.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              p.email.toLowerCase().includes(q) ||
              p.phone.includes(q)
          );
        }

        return {
          providers: list,
          total: list.length,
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

    const provList: ProviderItem[] = rawList.map((p) => {
      const isAct = p.isActive !== false;
      return {
        ...p,
        id: p.id || p._id?.toString() || p._id,
        isActive: isAct,
        status: p.status || (isAct ? 'Active' : 'Blocked'),
        createdAt: p.createdAt || p.registeredOn || p.joinedAt,
        registeredOn: p.registeredOn || p.createdAt,
      };
    });

    return {
      providers: provList,
      total: res?.total ?? provList.length,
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
      providerId: res?.providerId,
      isActive: isAct,
      status: res?.status || (isAct ? 'Active' : 'Blocked'),
      registeredOn: res?.registeredOn || res?.createdAt,
      gyms: Array.isArray(res?.gyms) ? res.gyms : [],
    };
  },

  createProvider: async (data: {
    name: string;
    email: string;
    phone: string;
    password?: string;
  }): Promise<ProviderItem> => {
    return request<ProviderItem>(
      '/admin/providers',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      () => {
        // Generate valid 24-character hexadecimal MongoDB ObjectId
        const hexTimestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
        const randomHex = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const mongoId = `${hexTimestamp}${randomHex}`;

        // Compute sequential Provider ID in GYMON-PROID00001 format
        let maxSeq = 0;
        localProviders.forEach((p) => {
          if (p.providerId && p.providerId.startsWith('GYMON-PROID')) {
            const num = parseInt(p.providerId.replace('GYMON-PROID', ''), 10);
            if (!isNaN(num) && num > maxSeq) maxSeq = num;
          }
        });
        const nextSeq = Math.max(maxSeq + 1, 1);
        const assignedProviderId = `GYMON-PROID${String(nextSeq).padStart(5, '0')}`;

        const newProvider: ProviderItem = {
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
        localProviders.unshift(newProvider);
        persistLocalState();
        return newProvider;
      }
    );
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

    const leadsList: LeadItem[] = Array.isArray(res)
      ? res
      : Array.isArray(res?.leads)
        ? res.leads
        : Array.isArray(res?.data)
          ? res.data
          : [];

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
    try {
      const res = await request<any>(
        '/admin/admins',
        { method: 'GET' },
        () => localAdmins
      );
      const list = Array.isArray(res) ? res : (res as any)?.data || (res as any)?.admins || [];
      if (list && list.length > 0) {
        return list.map((a: any) => ({
          id: a.id || a._id,
          name: a.name,
          email: a.email,
          phone: a.phone || '+91 98765 43210',
          role: a.adminRole === 'Super Admin' || a.email === 'admin@gymon.in' ? 'Super Admin' : 'Sub Admin',
          status: a.status || (a.isActive !== false ? 'Active' : 'Inactive'),
          lastActive: a.lastActive || 'Active Today',
          createdAt: a.createdAt || '10 Jul 2025',
        }));
      }
      return localAdmins;
    } catch {
      return localAdmins;
    }
  },

  seedAdminUsers: async (): Promise<AdminUserItem[]> => {
    localAdmins = [...initialAdminUsers];
    persistLocalState();
    return localAdmins;
  },

  createAdminUser: async (data: {
    name: string;
    email: string;
    phone: string;
    role: 'Super Admin' | 'Sub Admin';
  }): Promise<AdminUserItem> => {
    return request<AdminUserItem>(
      '/admin/admins',
      {
        method: 'POST',
        body: JSON.stringify(data),
      },
      () => {
        const newAdmin: AdminUserItem = {
          id: `ADM-${Date.now()}`,
          name: data.name,
          email: data.email,
          phone: data.phone,
          role: data.role,
          status: 'Active',
          lastActive: 'Active Now',
          createdAt: 'Just now',
        };
        localAdmins.unshift(newAdmin);
        persistLocalState();
        return newAdmin;
      }
    );
  },

  updateAdminUser: async (
    id: string,
    data: Partial<AdminUserItem>
  ): Promise<AdminUserItem> => {
    const admin = localAdmins.find((a) => a.id === id || a._id === id);
    if (admin) {
      Object.assign(admin, data);
      persistLocalState();
      return admin;
    }
    throw new Error('Admin not found');
  },

  updateAdminStatus: async (id: string, status: 'Active' | 'Inactive'): Promise<AdminUserItem> => {
    const admin = localAdmins.find((a) => a.id === id || a._id === id);
    if (admin) {
      admin.status = status;
      persistLocalState();
      return admin;
    }
    throw new Error('Admin not found');
  },

  deleteAdminUser: async (id: string): Promise<void> => {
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
    return localCities;
  },

  createCity: async (name: string): Promise<MasterCity> => {
    const newCity: MasterCity = {
      id: `city-${Date.now()}`,
      name,
      status: 'Active',
      createdOn: 'Today',
    };
    localCities.push(newCity);
    return newCity;
  },

  deleteCity: async (id: string): Promise<void> => {
    localCities = localCities.filter((c) => c.id !== id);
  },

  getFacilities: async (): Promise<MasterFacility[]> => {
    return localFacilities;
  },

  createFacility: async (name: string): Promise<MasterFacility> => {
    const newFac: MasterFacility = {
      id: `fac-${Date.now()}`,
      name,
      status: 'Active',
      createdOn: 'Today',
    };
    localFacilities.push(newFac);
    return newFac;
  },

  deleteFacility: async (id: string): Promise<void> => {
    localFacilities = localFacilities.filter((f) => f.id !== id);
  },

  getGymTypes: async (): Promise<MasterGymType[]> => {
    return localGymTypes;
  },

  createGymType: async (name: string): Promise<MasterGymType> => {
    const newType: MasterGymType = {
      id: `gt-${Date.now()}`,
      name,
      status: 'Active',
      createdOn: 'Today',
    };
    localGymTypes.push(newType);
    return newType;
  },

  deleteGymType: async (id: string): Promise<void> => {
    localGymTypes = localGymTypes.filter((t) => t.id !== id);
  },

  getCrowdLevels: async (): Promise<MasterCrowdLevel[]> => {
    return localCrowdLevels;
  },

  createCrowdLevel: async (name: string): Promise<MasterCrowdLevel> => {
    const newLevel: MasterCrowdLevel = {
      id: `cl-${Date.now()}`,
      name,
      status: 'Active',
      createdOn: 'Today',
    };
    localCrowdLevels.push(newLevel);
    return newLevel;
  },

  deleteCrowdLevel: async (id: string): Promise<void> => {
    localCrowdLevels = localCrowdLevels.filter((cl) => cl.id !== id);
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
};
