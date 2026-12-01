// ==================== DASHBOARD ANALYTICS TYPES ====================

export type DateRangeKey =
  | 'all'
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'month'
  | 'last_month'
  | 'year'
  | 'last_year'
  | 'custom';

export interface DateFilterValue {
  range: DateRangeKey;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
}

export interface KpiCardData {
  title: string;
  value: number | string;
  numericValue: number;
  growth: number; // percentage change vs previous equivalent period
  isCurrency?: boolean;
  colorScheme: 'purple' | 'blue' | 'green' | 'orange' | 'red';
  sparkline: number[];
  redirectUrl: string;
  tooltip?: string;
}

export interface RevenueChartPoint {
  label: string;
  revenue: number;
  previousRevenue: number;
  dateStr?: string;
}

export interface GymRegChartPoint {
  label: string;
  total: number;
  active: number;
  pending: number;
}

export interface ProviderRegChartPoint {
  label: string;
  new: number;
  active: number;
  inactive: number;
}

export interface StatusDistributionItem {
  name: string;
  value: number;
  color: string;
  percentage: number;
  redirectUrl?: string;
}

export interface LeadGenChartPoint {
  label: string;
  total: number;
  converted: number;
}

export interface LeadJourneyStage {
  stage: string;
  count: number;
  percentage: number;
  color?: string;
}

export interface LocationAnalyticsItem {
  city: string;
  gyms: number;
  activeGyms: number;
  providers: number;
  leads: number;
  convertedLeads: number;
  revenue: number;
}

export interface TopGymItem {
  rank: number;
  gymId: string;
  gymName: string;
  providerName: string;
  location: string;
  status: string;
  views: number;
  leads: number;
  converted: number;
  conversionRate: number;
  revenue: number;
}

export interface TopProviderItem {
  rank: number;
  providerId: string;
  providerName: string;
  totalGyms: number;
  activeGyms: number;
  leads: number;
  converted: number;
  conversionRate: number;
  revenue: number;
  status: string;
}

export interface RecentLeadEnquiry {
  id: string;
  customerName: string;
  gymName: string;
  providerName: string;
  enquiryDate: string;
  status: string;
}

export interface RecentTransactionItem {
  id: string;
  providerName: string;
  gymName: string;
  customerName: string;
  paymentType: string;
  amount: number;
  date: string;
  status: 'Successful' | 'Pending' | 'Failed' | 'Refunded';
}

export interface RecentActivityItem {
  id: string;
  type: string;
  title: string;
  description: string;
  date: string;
  link: string;
}

export interface AttentionItem {
  id: string;
  title: string;
  subtitle: string;
  link: string;
}

export interface AdminAttentionData {
  pendingGymApprovals: {
    count: number;
    items: AttentionItem[];
  };
  unconvertedLeads: {
    count: number;
    items: AttentionItem[];
  };
  blockedProviders: {
    count: number;
    items: AttentionItem[];
  };
}

export interface DashboardAnalyticsPayload {
  range: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  gyms: {
    total: number;
    active: number;
    pending: number;
    growth: number;
  };
  providers: {
    total: number;
    active: number;
    inactive: number;
    growth: number;
  };
  leads: {
    total: number;
    converted: number;
    conversionRate: number;
    growth: number;
  };
  revenue: {
    periodRevenue: number;
    monthlyRevenue: number;
    todayRevenue: number;
    growth: number;
  };
  revenueTrend: RevenueChartPoint[];
  gymRegistrationsTrend: GymRegChartPoint[];
  providerRegistrationsTrend: ProviderRegChartPoint[];
  gymStatusDistribution: StatusDistributionItem[];
  providerStatusDistribution: StatusDistributionItem[];
  leadGenerationTrend: LeadGenChartPoint[];
  leadConversionJourney: LeadJourneyStage[];
  locationAnalytics: LocationAnalyticsItem[];
  topGyms: TopGymItem[];
  topProviders: TopProviderItem[];
  recentLeads: RecentLeadEnquiry[];
  recentTransactions: RecentTransactionItem[];
  attentionCentre: AdminAttentionData;
  recentActivity: RecentActivityItem[];
}
