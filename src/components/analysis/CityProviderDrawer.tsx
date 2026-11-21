import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X,
  Building2,
  Dumbbell,
  Search,
  Phone,
  Mail,
  ArrowRight,
  TrendingUp,
  MapPin,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';

export interface CityProviderDetail {
  id: string;
  providerName: string;
  businessName: string;
  phone: string;
  email: string;
  gymsCount: number;
  totalLeads: number;
  convertedLeads: number;
  activeLeads: number;
  revenueThisMonth: number;
  status: 'Active' | 'Pending' | 'Suspended' | 'Blocked';
}

export interface CityAnalysisData {
  cityId: string;
  cityName: string;
  cityTag: string; // e.g. "City-1"
  totalGyms: number;
  totalProviders: number;
  totalCustomers: number;
  // Filtered period metrics
  periodRevenue: number;
  periodConvertedLeads: number;
  periodTotalLeads: number;
  // Customer view metrics
  periodAmountSpent: number;
  periodConvertedEntries: number;
  periodRequestedEntries: number;
  providers: CityProviderDetail[];
}

interface CityProviderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cityData: CityAnalysisData | null;
  activeFilterPeriodName: string;
}

export default function CityProviderDrawer({
  isOpen,
  onClose,
  cityData,
  activeFilterPeriodName,
}: CityProviderDrawerProps) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');

  if (!isOpen || !cityData) return null;

  const filteredProviders = cityData.providers.filter(
    (p) =>
      p.providerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.businessName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const cityTotalRevenueThisMonth = cityData.providers.reduce(
    (sum, p) => sum + p.revenueThisMonth,
    0
  );
  const cityTotalConverted = cityData.providers.reduce(
    (sum, p) => sum + p.convertedLeads,
    0
  );
  const cityTotalLeads = cityData.providers.reduce(
    (sum, p) => sum + p.totalLeads,
    0
  );
  const conversionRate =
    cityTotalLeads > 0 ? ((cityTotalConverted / cityTotalLeads) * 100).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-2xl bg-slate-50 shadow-2xl flex flex-col border-l border-slate-200">
          {/* Drawer Header (Clean Light Theme) */}
          <div className="bg-white border-b border-slate-200 p-6 pb-7">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-black tracking-wide bg-teal-50 text-teal-700 border border-teal-200/80">
                  {cityData.cityTag}
                </span>
                <span className="text-xs font-semibold text-slate-600 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-[#00A389]" />
                  <span>City Analysis Detail</span>
                </span>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4">
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Providers in {cityData.cityName}
              </h2>
              <p className="text-xs text-slate-500 mt-1 flex items-center space-x-2">
                <span>Detailed lead pipeline, gym counts & revenue analytics</span>
                <span className="text-slate-300">·</span>
                <span className="text-[#00A389] font-bold">{activeFilterPeriodName}</span>
              </p>
            </div>

            {/* Quick KPI Strip inside Drawer */}
            <div className="grid grid-cols-4 gap-2.5 mt-5">
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Providers</div>
                <div className="text-base font-black text-slate-900 mt-0.5">
                  {cityData.providers.length}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">City Gyms</div>
                <div className="text-base font-black text-teal-700 mt-0.5">
                  {cityData.totalGyms}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">This Month</div>
                <div className="text-base font-black text-emerald-700 mt-0.5">
                  ₹{cityTotalRevenueThisMonth.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-2.5 border border-slate-200/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Conv. Rate</div>
                <div className="text-base font-black text-amber-700 mt-0.5">
                  {conversionRate}%
                </div>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="p-4 bg-white border-b border-slate-200">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search provider by name, business, or email..."
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-teal-500 focus:bg-white transition-all"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Providers List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {filteredProviders.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-2xl border border-dashed border-slate-300 p-6">
                <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No providers found</p>
                <p className="text-xs text-slate-400 mt-1">
                  Try adjusting your search query.
                </p>
              </div>
            ) : (
              filteredProviders.map((provider) => {
                const provConvRate =
                  provider.totalLeads > 0
                    ? ((provider.convertedLeads / provider.totalLeads) * 100).toFixed(0)
                    : '0';

                return (
                  <div
                    key={provider.id}
                    className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs hover:border-teal-400 transition-all hover:shadow-md"
                  >
                    {/* Provider Top Header */}
                    <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <div className="flex items-center space-x-2">
                          <h4 className="text-sm font-black text-slate-900">
                            {provider.providerName}
                          </h4>
                          <span className="flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <ShieldCheck className="w-3 h-3" />
                            <span>{provider.status}</span>
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-600 mt-0.5">
                          {provider.businessName}
                        </p>
                      </div>

                      <div className="text-right">
                        <div className="text-[10px] font-bold text-slate-400 uppercase">
                          Revenue this month
                        </div>
                        <div className="text-sm font-black text-emerald-600">
                          ₹{provider.revenueThisMonth.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Contact & Gyms */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-3 text-xs text-slate-600 border-b border-slate-100">
                      <div className="flex items-center space-x-1.5">
                        <Dumbbell className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="font-bold text-slate-800">{provider.gymsCount} Gyms</span>
                        <span className="text-[10px] text-slate-400">in {cityData.cityName}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 truncate">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{provider.phone}</span>
                      </div>
                      <div className="flex items-center space-x-1.5 truncate col-span-2 sm:col-span-1">
                        <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{provider.email}</span>
                      </div>
                    </div>

                    {/* Lead Breakdown Strip (as drawn in wireframe) */}
                    <div className="mt-3 bg-slate-50 rounded-xl p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Total Leads
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {provider.totalLeads}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Converted
                        </span>
                        <span className="font-extrabold text-emerald-600">
                          {provider.convertedLeads}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Follow-up
                        </span>
                        <span className="font-extrabold text-amber-600">
                          {provider.activeLeads}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">
                          Conversion Rate
                        </span>
                        <span className="font-extrabold text-teal-700">
                          {provConvRate}%
                        </span>
                      </div>
                    </div>

                    {/* Direct Action Button as marked in wireframe: "button to provider analysis page" */}
                    <div className="mt-3.5 flex items-center justify-end space-x-2">
                      <button
                        onClick={() => {
                          onClose();
                          navigate(`/providers/${provider.id}`);
                        }}
                        className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/90 text-xs font-bold transition-all shadow-2xs cursor-pointer"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
                        <span>Provider Analysis Page</span>
                        <ArrowRight className="w-3.5 h-3.5 text-teal-600" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Drawer Footer */}
          <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Showing {filteredProviders.length} of {cityData.providers.length} registered providers
            </span>
            <button
              onClick={() => {
                onClose();
                navigate('/providers');
              }}
              className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center space-x-1 cursor-pointer"
            >
              <span>Manage all providers</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

