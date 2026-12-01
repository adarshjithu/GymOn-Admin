import type { ComponentType } from 'react';

export interface NavItem {
  name: string;
  icon: ComponentType<{ className?: string }>;
  badge?: number;
  subItems?: string[];
}

export type GymStatus = 'APPROVED' | 'PENDING_APPROVAL' | 'DRAFT' | 'REJECTED' | 'Live' | 'Draft' | 'Pending Review' | 'Deactivated';

export interface IGPSLocation {
  latitude: number;
  longitude: number;
}

export interface IOpeningHour {
  day: string;
  open: string;
  close: string;
  isClosed?: boolean;
  slotName?: string;
}

export interface IHoliday {
  date: string;
  name: string;
  isClosed: boolean;
}

export type PricingPlanType =
  | 'DAY_PASS'
  | 'MONTHLY_1'
  | 'MONTHLY_3'
  | 'MONTHLY_6'
  | 'YEARLY_1';

export interface IPriceHistoryRecord {
  _id?: string;
  id?: string;
  planType: PricingPlanType;
  price: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  changedBy?: string;
  changedByRole?: 'ADMIN' | 'PROVIDER' | 'SYSTEM';
  changeReason?: string;
  createdAt?: string;
}

export interface GymItem {
  id: string;
  _id?: string;
  gymId?: string; // e.g. GN-G-26-00001
  gymName: string;
  slug: string;
  address: string;
  city: string;
  phoneNumber?: string;
  gymType?: string; // Unisex, Men Only, Women Only
  dayPassPrice: number; // Entry fee
  monthlyMembershipPrice?: number;
  threeMonthMembershipPrice?: number;
  priceHistory?: IPriceHistoryRecord[];
  changeReason?: string;
  description?: string;
  gymRules?: string;
  photos?: string[];
  facilities?: string[];
  holidays?: IHoliday[];
  holidayDates?: (Date | string | IHoliday)[];
  openingHours?: IOpeningHour[] | string;
  gpsLocation?: IGPSLocation;
  status: 'Live' | 'Draft' | 'Pending Review' | 'Deactivated' | 'APPROVED' | 'PENDING_APPROVAL' | 'REJECTED' | 'DRAFT';
  isApproved: boolean;
  isActive: boolean;
  providerId?: string;
  providerName: string;
  providerEmail?: string;
  providerPhone?: string;
  provider?: {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    phone?: string;
  };
  submittedOn?: string;
  approvedOn?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProviderItem {
  id: string;
  _id?: string;
  providerId?: string;
  name: string;
  businessName?: string;
  email: string;
  phone: string;
  password?: string;
  gstNumber?: string;
  role: 'provider' | 'sub_provider' | 'admin';
  status: 'Active' | 'Pending' | 'Suspended' | 'Blocked';
  isActive: boolean;
  gymsCount: number;
  registeredGyms?: GymItem[];
  subProvidersCount?: number;
  pendingGymsCount?: number;
  approvedGymsCount?: number;
  registeredOn?: string;
  joinedAt?: string;
  lastLogin?: string;
  blockReason?: string;
  blockedAt?: string;
  createdAt?: string;
  updatedAt?: string;
  timeline?: {
    date: string;
    title: string;
  }[];
}

export type LeadStatus = 'New' | 'Viewed' | 'Contacted' | 'Closed' | 'NEW' | 'CONTACTED' | 'CLOSED' | 'VIEWED';

export interface LeadItem {
  id: string;
  _id?: string;
  customerName: string;
  customerPhone: string;
  originalPhone?: string;
  editedPhone?: string;
  isPhoneEdited?: boolean;
  phoneEditedBy?: string;
  phoneEditedAt?: string;
  customerEmail?: string;
  gymName: string;
  gymCity?: string;
  providerName: string;
  visitDate: string;
  time: string;
  status: 'New' | 'Viewed' | 'Contacted' | 'Closed' | 'NEW' | 'CONTACTED' | 'CLOSED' | 'VIEWED';
  planType?: string;
  priceAtBooking?: number;
  source?: string;
  message?: string;
  createdAt?: string;
}

export interface CustomerEnquiry {
  id: string;
  dateTime: string;
  gymName: string;
  providerName: string;
  status: 'Completed' | 'Pending';
}

export interface CustomerItem {
  id: string;
  name: string;
  phone: string;
  originalPhone?: string;
  editedPhone?: string;
  isPhoneEdited?: boolean;
  phoneEditedBy?: string; // 'provider' | 'customer' | 'admin'
  phoneEditedAt?: string;
  email: string;
  enquiriesCount: number;
  lastEnquiry: string;
  joinedOn: string;
  city?: string;
  enquiryHistory: CustomerEnquiry[];
}

export interface MasterCity {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export interface MasterFacility {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export interface MasterGymType {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export interface MasterCrowdLevel {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export interface MasterBlogCategory {
  id: string;
  name: string;
  status: 'Active' | 'Inactive';
  createdOn: string;
}

export type AdminRole = 'super_admin' | 'sub_admin';

export interface AdminUserItem {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role: AdminRole;
  status: 'Active' | 'Inactive';
  lastActive?: string;
  createdAt?: string;
}

export interface ActivityLogItem {
  id: string;
  dateTime: string;
  admin: string;
  action: string;
  details: string;
}

export interface GeneralSettings {
  platformName: string;
  supportEmail: string;
  supportWhatsApp: string;
  privacyPolicyUrl: string;
  termsConditionsUrl: string;
  logoUrl?: string;
}

export interface DashboardStats {
  totalProviders: number;
  providersDelta: string;
  totalGyms: number;
  liveGyms: number;
  draftGyms: number;
  todaysLeads: number;
  leadsDelta: string;
  pendingApprovals: number;
  recentProviders: ProviderItem[];
  recentLeads: LeadItem[];
  gyms?: {
    total: number;
    approved: number;
    pending: number;
    rejected: number;
    draft: number;
  };
  providers?: {
    total: number;
    active: number;
  };
  leads?: {
    total: number;
    new: number;
  };
  recentPendingGyms?: GymItem[];
}

// ==================== BLOG MANAGEMENT ====================

export type BlogStatus = 'draft' | 'published';

export interface BlogSEO {
  metaTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  canonicalUrl?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
}

export interface BlogItem {
  id: string;
  _id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImageAlt?: string;
  category: string;
  author: string;
  seo?: BlogSEO;
  status: BlogStatus;
  publishedAt?: string | null;
  readingTimeMinutes?: number;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface BlogListResponse {
  blogs: BlogItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: {
    total: number;
    published: number;
    draft: number;
  };
}

export interface FaqItem {
  id: string;
  _id?: string;
  question: string;
  answer: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface FaqListResponse {
  faqs: FaqItem[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: {
    total: number;
    active: number;
    inactive: number;
  };
}

export interface ContactMessageItem {
  id: string;
  _id?: string;
  name: string;
  email: string;
  message: string;
  isResolved: boolean;
  resolvedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactListResponse {
  contacts: ContactMessageItem[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: {
    total: number;
    pending: number;
    resolved: number;
  };
}

export interface GymOnContactInfo {
  id?: string;
  email: string;
  phone: string;
  location: string;
  updatedAt?: string;
}
