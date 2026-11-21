import { useState, useEffect } from 'react';
import { useLocation, useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Download,
  ArrowLeft,
  ArrowRight,
  User,
  History,
  Phone,
  Edit2,
  Check,
  X,
  MapPin,
  Mail,
  Calendar,
  Clock,
  Dumbbell,
  CreditCard,
  Building2,
  Copy,
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  Loader2,
  CheckCircle2,
} from 'lucide-react';
import type { CustomerItem } from '../types';
import { adminApi } from '../api/adminApi';

export default function Customers() {
  const { customerId } = useParams<{ customerId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const passedCityFilter = (location.state as any)?.cityFilter;

  // Track origin from City Analysis
  const fromCityId =
    searchParams.get('cityId') ||
    (typeof window !== 'undefined'
      ? sessionStorage.getItem('gymon_from_city_id_cust')
      : null);

  const fromCityName =
    searchParams.get('cityName') ||
    (typeof window !== 'undefined'
      ? sessionStorage.getItem('gymon_city_name_cust')
      : null);

  const isFromCity =
    searchParams.get('from') === 'city-analysis' ||
    (typeof window !== 'undefined' &&
      !!sessionStorage.getItem('gymon_from_city_analysis_cust'));

  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState(passedCityFilter || 'All');
  const [mobileTab, setMobileTab] = useState<'list' | 'details'>('list');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    if (passedCityFilter) {
      setCityFilter(passedCityFilter);
    }
  }, [passedCityFilter]);

  // Clean up session storage when navigating cleanly to generic customers list
  useEffect(() => {
    if (!customerId && typeof window !== 'undefined') {
      sessionStorage.removeItem('gymon_from_city_analysis_cust');
      sessionStorage.removeItem('gymon_city_name_cust');
      sessionStorage.removeItem('gymon_from_city_id_cust');
    }
  }, [customerId]);

  // Edit Phone Modal state
  const [isEditPhoneModalOpen, setIsEditPhoneModalOpen] = useState(false);
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [editedByInput, setEditedByInput] = useState<string>('provider');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Fetch customers on mount
  useEffect(() => {
    setIsLoading(true);
    adminApi
      .getCustomers()
      .then((res) => {
        const list = Array.isArray(res) ? res : (res as any)?.customers || [];
        setCustomers(list);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Failed to load customers:', err);
        setIsLoading(false);
      });
  }, []);

  // When customerId changes or customers load, match the requested customer
  useEffect(() => {
    if (customerId && customers.length > 0) {
      const cleanId = customerId.trim().toLowerCase();
      const cleanNoHyphen = cleanId.replace(/[-_ ]/g, '');

      let found = customers.find((c) => {
        const cId = c.id.toLowerCase();
        const cIdNoHyphen = cId.replace(/[-_ ]/g, '');
        return (
          cId === cleanId ||
          cIdNoHyphen === cleanNoHyphen ||
          c.name.toLowerCase() === cleanId
        );
      });

      // Fuzzy match fallback by name or partial id
      if (!found) {
        found = customers.find(
          (c) =>
            c.name.toLowerCase().includes(cleanId) ||
            cleanId.includes(c.id.toLowerCase()) ||
            c.email.toLowerCase().includes(cleanId)
        );
      }

      if (found) {
        setSelectedCustomer(found);
      }
    } else if (!customerId && customers.length > 0 && !selectedCustomer) {
      setSelectedCustomer(customers[0]!);
    }
  }, [customerId, customers, selectedCustomer]);

  const handleCopy = (text: string, label: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedText(label);
      setTimeout(() => setCopiedText(null), 2000);
    }
  };

  const handleBack = () => {
    if (isFromCity && fromCityId) {
      navigate(`/analysis/city/${fromCityId}?tab=customer`);
    } else if (
      typeof window !== 'undefined' &&
      sessionStorage.getItem('gymon_from_city_analysis_cust')
    ) {
      navigate(sessionStorage.getItem('gymon_from_city_analysis_cust')!);
    } else {
      navigate('/customers');
    }
  };

  const isCustomerPhoneEdited = (cust: CustomerItem | null | undefined) => {
    if (!cust) return false;
    return !!(
      cust.isPhoneEdited &&
      cust.originalPhone &&
      cust.originalPhone !== (cust.editedPhone || cust.phone)
    );
  };

  const filteredCustomers = (customers || []).filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      q === '' ||
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.originalPhone && c.originalPhone.includes(q)) ||
      c.email.toLowerCase().includes(q);

    const matchesCity = cityFilter === 'All' || c.city === cityFilter;

    return matchesSearch && matchesCity;
  });

  const handleSelectCustomer = (cust: CustomerItem) => {
    setSelectedCustomer(cust);
    setMobileTab('details');
  };

  const handleSavePhone = async () => {
    if (!selectedCustomer || !newPhoneInput.trim()) return;
    try {
      const updated = await adminApi.updateCustomerPhone(
        selectedCustomer.id,
        newPhoneInput.trim(),
        editedByInput
      );
      setCustomers((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setSelectedCustomer(updated);
      setIsEditPhoneModalOpen(false);
      setFeedbackMessage('Customer phone number updated successfully!');
      setTimeout(() => setFeedbackMessage(null), 3500);
    } catch (err: any) {
      alert(err?.message || 'Failed to update customer phone.');
    }
  };

  // =========================================================================
  // VIEW A: DEDICATED CUSTOMER DETAILS VIEW (/customers/:customerId)
  // =========================================================================
  if (customerId) {
    if (isLoading) {
      return (
        <div className="py-24 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-8 h-8 text-[#00A389] animate-spin" />
          <p className="text-xs font-semibold text-slate-500">
            Loading customer details...
          </p>
        </div>
      );
    }

    if (!selectedCustomer) {
      return (
        <div className="bg-white border border-slate-200/90 rounded-3xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-4 my-8">
          <div className="h-14 w-14 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto">
            <AlertTriangle className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              Customer Not Found
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Could not find customer details for identifier{' '}
              <span className="font-mono font-bold text-slate-700">
                {customerId}
              </span>
              .
            </p>
          </div>
          <button
            onClick={handleBack}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] shadow-xs inline-flex items-center space-x-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>
              {isFromCity
                ? `Back to ${fromCityName || 'City'} Customers`
                : 'Back to Customers'}
            </span>
          </button>
        </div>
      );
    }

    const completedVisits = (selectedCustomer.enquiryHistory || []).filter(
      (e) => e.status === 'Completed'
    ).length;
    const amountSpent = (selectedCustomer.enquiriesCount || 0) * 450;
    const preferredGym =
      selectedCustomer.enquiryHistory && selectedCustomer.enquiryHistory.length > 0
        ? selectedCustomer.enquiryHistory[0].gymName
        : 'Iron Fitness';
    const preferredProvider =
      selectedCustomer.enquiryHistory && selectedCustomer.enquiryHistory.length > 0
        ? selectedCustomer.enquiryHistory[0].providerName
        : 'ISMAIL';
    const customerCity =
      selectedCustomer.city || fromCityName || 'Kochi';
    const isEdited = isCustomerPhoneEdited(selectedCustomer);

    return (
      <div className="space-y-6">
        {/* Top Back Navigation & Spec Tag */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            {isFromCity ? (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleBack}
                  className="inline-flex items-center space-x-2 text-xs font-bold text-slate-700 hover:text-[#00A389] transition-colors cursor-pointer bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs hover:border-[#00A389]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to {fromCityName || 'City'} Customers</span>
                </button>
                <button
                  onClick={() => navigate('/customers')}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-600 hover:underline cursor-pointer"
                >
                  (or All Customers)
                </button>
              </div>
            ) : (
              <button
                onClick={() => navigate('/customers')}
                className="inline-flex items-center space-x-2 text-xs font-bold text-slate-700 hover:text-[#00A389] transition-colors cursor-pointer bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs hover:border-[#00A389]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Customers</span>
              </button>
            )}
          </div>
        </div>

        {/* Feedback Banner */}
        {feedbackMessage && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center justify-between animate-in fade-in duration-200">
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{feedbackMessage}</span>
            </div>
            <button
              onClick={() => setFeedbackMessage(null)}
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer font-bold text-[11px]"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Customer Profile Header Card (Light Theme, Matching Reference Style) */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center space-x-4">
              <div className="h-16 w-16 rounded-2xl bg-teal-50 border border-teal-200 text-[#00A389] font-black text-2xl flex items-center justify-center shrink-0 shadow-xs">
                {selectedCustomer.name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .substring(0, 2)
                  .toUpperCase()}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                    {selectedCustomer.name}
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Active Customer
                  </span>
                  {isEdited && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      Mobile edited by {selectedCustomer.phoneEditedBy || 'provider'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-500">
                  <button
                    onClick={() => handleCopy(selectedCustomer.id, 'id')}
                    className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold text-[11px] transition-colors cursor-pointer"
                    title="Click to copy Customer ID"
                  >
                    <span>ID: {selectedCustomer.id.toUpperCase()}</span>
                    {copiedText === 'id' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3 text-slate-400" />
                    )}
                  </button>

                  <span className="inline-flex items-center space-x-1 text-slate-600 font-semibold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{customerCity}</span>
                  </span>

                  <span className="text-slate-400">
                    Registered on {selectedCustomer.joinedOn}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Action: Edit Phone */}
            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => {
                  setNewPhoneInput(
                    selectedCustomer.editedPhone || selectedCustomer.phone
                  );
                  setEditedByInput(
                    selectedCustomer.phoneEditedBy || 'provider'
                  );
                  setIsEditPhoneModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 hover:border-[#00A389] hover:text-[#00A389] transition-all cursor-pointer shadow-2xs flex items-center space-x-2"
              >
                <Edit2 className="w-3.5 h-3.5 text-[#00A389]" />
                <span>Edit Mobile Number</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4 Metric KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Total Enquiries / Visits
              </span>
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 text-[#00A389] flex items-center justify-center">
                <History className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              {selectedCustomer.enquiriesCount}
            </div>
            <p className="text-[11px] font-semibold text-emerald-600 mt-1">
              {completedVisits} completed sessions recorded
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Total Amount Spent
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tracking-tight">
              ₹{amountSpent.toLocaleString('en-IN')}
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-1">
              Estimated ₹450 / fitness entry
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Preferred Facility
              </span>
              <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center">
                <Dumbbell className="w-4 h-4" />
              </div>
            </div>
            <div className="text-base font-black text-slate-900 tracking-tight truncate">
              {preferredGym}
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 truncate">
              Provider: {preferredProvider}
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Last Activity
              </span>
              <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="text-base font-black text-slate-900 tracking-tight">
              {selectedCustomer.lastEnquiry}
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-1">
              Registered: {selectedCustomer.joinedOn.split(',')[0]}
            </p>
          </div>
        </div>

        {/* Two-Column Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT COLUMN: Customer Information (5 of 12) */}
          <div className="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-[#00A389]" />
                <h3 className="text-sm font-black text-slate-900 tracking-tight">
                  Personal & Contact Details
                </h3>
              </div>
              <button
                onClick={() => {
                  setNewPhoneInput(
                    selectedCustomer.editedPhone || selectedCustomer.phone
                  );
                  setEditedByInput(
                    selectedCustomer.phoneEditedBy || 'provider'
                  );
                  setIsEditPhoneModalOpen(true);
                }}
                className="text-xs font-bold text-[#00A389] hover:underline flex items-center space-x-1 cursor-pointer"
              >
                <span>Edit</span>
                <Edit2 className="w-3 h-3" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Full Name */}
              <div>
                <span className="text-slate-400 block font-medium">Full Name</span>
                <span className="font-bold text-slate-900 text-sm mt-0.5 block">
                  {selectedCustomer.name}
                </span>
              </div>

              {/* Mobile Number (Current / Edited) */}
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-slate-400 block font-medium">
                    Mobile Number
                  </span>
                  {isEdited && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/30">
                      Edited by {selectedCustomer.phoneEditedBy || 'provider'}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2 mt-1">
                  <span className="font-bold text-slate-900 text-sm font-mono">
                    {selectedCustomer.editedPhone || selectedCustomer.phone}
                  </span>
                  {isEdited && (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Current
                    </span>
                  )}
                </div>
              </div>

              {/* Before Editing Number (Shown when edited) */}
              {isEdited && (
                <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-2xl">
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="text-amber-900 font-bold text-[11px]">
                      Before Editing (Original) Number:
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-100 text-amber-800">
                      Original
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 font-mono font-bold text-slate-700 text-xs">
                    <span className="line-through decoration-slate-400">
                      {selectedCustomer.originalPhone}
                    </span>
                    {selectedCustomer.phoneEditedAt && (
                      <span className="text-[10px] font-normal text-slate-500 font-sans">
                        (Edited: {selectedCustomer.phoneEditedAt})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div>
                <span className="text-slate-400 block font-medium">
                  Email Address
                </span>
                <div className="flex items-center space-x-2 mt-0.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800 truncate">
                    {selectedCustomer.email}
                  </span>
                </div>
              </div>

              {/* Primary City / Region */}
              <div>
                <span className="text-slate-400 block font-medium">
                  Primary City / Region
                </span>
                <div className="flex items-center space-x-2 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800">
                    {customerCity}
                  </span>
                </div>
              </div>

              {/* Registration Date */}
              <div>
                <span className="text-slate-400 block font-medium">
                  Registration Date & Time
                </span>
                <div className="flex items-center space-x-2 mt-0.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-bold text-slate-800">
                    {selectedCustomer.joinedOn}
                  </span>
                </div>
              </div>

              {/* Verification & Status */}
              <div className="pt-2 border-t border-slate-100">
                <span className="text-slate-400 block font-medium mb-1.5">
                  Account Verification
                </span>
                <div className="flex items-center space-x-2 text-emerald-700 font-bold bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Phone & Email Verified</span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Enquiry & Visit History (7 of 12) */}
          <div className="lg:col-span-7 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900 tracking-tight">
                  Enquiry & Visit History
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Recorded fitness enquiries, facility check-ins and session bookings
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs">
                {selectedCustomer.enquiryHistory.length} Records
              </span>
            </div>

            {selectedCustomer.enquiryHistory.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 font-medium">
                No past enquiries recorded for this customer.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[500px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 text-[11px] font-bold uppercase">
                      <th className="py-3 px-3">Date & Time</th>
                      <th className="py-3 px-3">Gym Facility</th>
                      <th className="py-3 px-3">Provider</th>
                      <th className="py-3 px-3 text-right">Fee</th>
                      <th className="py-3 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {selectedCustomer.enquiryHistory.map((enq) => (
                      <tr key={enq.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                          {enq.dateTime}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-bold text-slate-900 block">
                            {enq.gymName}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {customerCity}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-700 font-semibold">
                          {enq.providerName}
                        </td>
                        <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-800">
                          ₹450
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center space-x-1 ${
                              enq.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            <span>{enq.status}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Edit Phone Modal (Dedicated View) */}
        {isEditPhoneModalOpen && selectedCustomer && (
          <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-slate-900 tracking-tight">
                    Edit Mobile Number
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Update customer mobile number while retaining before-editing number
                  </p>
                </div>
                <button
                  onClick={() => setIsEditPhoneModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium mb-1">
                    Customer Name
                  </span>
                  <span className="font-bold text-slate-800 text-sm block">
                    {selectedCustomer.name}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block font-medium mb-1">
                    Before Editing (Original) Number
                  </span>
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-slate-700 flex items-center space-x-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {selectedCustomer.originalPhone || selectedCustomer.phone}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-slate-700 block font-bold mb-1">
                    New Mobile Number *
                  </label>
                  <input
                    type="text"
                    value={newPhoneInput}
                    onChange={(e) => setNewPhoneInput(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-slate-700 block font-bold mb-1">
                    Edited By
                  </label>
                  <select
                    value={editedByInput}
                    onChange={(e) => setEditedByInput(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389]"
                  >
                    <option value="provider">Provider</option>
                    <option value="customer">Customer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <p className="text-[10px] text-slate-400 mt-1">
                    This will appear as &quot;Mobile no. Edited by {editedByInput}&quot;.
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-2">
                <button
                  onClick={() => setIsEditPhoneModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSavePhone}
                  className="px-5 py-2 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center space-x-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Number</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW B: CUSTOMERS SPLIT SCREEN VIEW (/customers)
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Title & Spec Tag */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Customers
          </h1>
        </div>
      </div>

      {/* Success Notification Banner */}
      {feedbackMessage && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs font-bold text-emerald-800 flex items-center justify-between animate-in fade-in duration-200">
          <div className="flex items-center space-x-2">
            <Check className="h-4 w-4 text-emerald-600" />
            <span>{feedbackMessage}</span>
          </div>
          <button
            onClick={() => setFeedbackMessage(null)}
            className="text-emerald-700 hover:text-emerald-900 cursor-pointer font-bold text-[11px]"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Filter Bar (SA-007) */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="flex-1 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, current or original mobile..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#00A389] focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center space-x-2">
          {/* City Filter */}
          <div className="flex-1 sm:flex-none flex items-center space-x-1.5 text-xs text-slate-600 font-medium">
            <span className="hidden xs:inline">City:</span>
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#00A389]"
            >
              <option value="All">All Cities</option>
              <option value="Kochi">Kochi</option>
              <option value="Thrissur">Thrissur</option>
              <option value="Calicut">Calicut</option>
              <option value="Trivandrum">Trivandrum</option>
            </select>
          </div>

          {/* Export Button */}
          <button
            onClick={() => alert('Exporting customers data to CSV...')}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5 cursor-pointer shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span className="hidden xs:inline">Export</span>
          </button>
        </div>
      </div>

      {/* MOBILE SEGMENTED TABS (Visible only on < lg screens) */}
      <div className="lg:hidden flex items-center bg-slate-100 p-1 rounded-xl">
        <button
          onClick={() => setMobileTab('list')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
            mobileTab === 'list'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>Customer List ({filteredCustomers.length})</span>
        </button>
        <button
          onClick={() => setMobileTab('details')}
          className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center space-x-1.5 ${
            mobileTab === 'details'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <History className="h-3.5 w-3.5" />
          <span>{selectedCustomer ? selectedCustomer.name : 'Details'}</span>
        </button>
      </div>

      {/* SPLIT SCREEN LAYOUT (SA-007) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: CUSTOMERS LIST (5 of 12 cols) */}
        <div
          className={`lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-hidden flex flex-col ${
            mobileTab === 'details' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200 font-bold text-xs text-slate-700 flex items-center justify-between">
            <span>Customers ({filteredCustomers.length})</span>
            <span className="text-[10px] text-slate-400 font-medium">
              Tap to inspect
            </span>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto max-h-[640px]">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 font-medium">
                No customers found matching your criteria.
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const isSelected = selectedCustomer?.id === cust.id;
                const hasEditedPhone = isCustomerPhoneEdited(cust);

                return (
                  <div
                    key={cust.id}
                    onClick={() => handleSelectCustomer(cust)}
                    className={`p-4 transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-teal-50/60 border-l-4 border-l-[#00A389]'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className={`h-9 w-9 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                          isSelected
                            ? 'bg-[#00A389] text-white shadow-xs'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {cust.name
                          .split(' ')
                          .map((n) => n[0])
                          .join('')
                          .substring(0, 2)
                          .toUpperCase()}
                      </div>
                      <div className="truncate">
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {cust.name}
                        </div>
                        {hasEditedPhone ? (
                          <div className="text-[11px] space-y-0.5 mt-0.5">
                            <div className="flex items-center space-x-1 font-bold text-slate-900">
                              <span>{cust.editedPhone || cust.phone}</span>
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/20">
                                Edited
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Orig: <span className="line-through">{cust.originalPhone}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400 font-medium truncate">
                            {cust.phone}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0 ml-2">
                      <span className="text-xs font-bold text-slate-800 block">
                        {cust.enquiriesCount} Enquiries
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {cust.lastEnquiry}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: CUSTOMER DETAILS (7 of 12 cols) */}
        <div
          className={`lg:col-span-7 space-y-6 ${
            mobileTab === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          {selectedCustomer ? (
            <>
              {/* Back button on mobile */}
              <div className="lg:hidden">
                <button
                  onClick={() => setMobileTab('list')}
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-slate-600 hover:text-[#00A389] transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to Customer List</span>
                </button>
              </div>

              {/* Customer Info Card */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <h3 className="text-sm font-black text-slate-800 tracking-tight">
                      Customer Details
                    </h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 font-mono">
                      {selectedCustomer.id.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => navigate(`/customers/${selectedCustomer.id}`)}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      title="Open dedicated customer profile page"
                    >
                      <span>Full Profile</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#00A389]" />
                    </button>

                    <button
                      onClick={() => {
                        setNewPhoneInput(
                          selectedCustomer.editedPhone || selectedCustomer.phone
                        );
                        setEditedByInput(
                          selectedCustomer.phoneEditedBy || 'provider'
                        );
                        setIsEditPhoneModalOpen(true);
                      }}
                      className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
                      title="Edit Customer Phone Number"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-[#00A389]" />
                      <span>Edit Phone</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-xs">
                  {/* Full Name */}
                  <div>
                    <span className="text-slate-400 block font-medium">Full Name</span>
                    <span className="font-bold text-slate-800 text-sm">
                      {selectedCustomer.name}
                    </span>
                  </div>

                  {/* Mobile Number (Current / Edited) */}
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="text-slate-400 block font-medium">
                        Mobile Number
                      </span>
                      {isCustomerPhoneEdited(selectedCustomer) && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/30">
                          Mobile no. Edited by {selectedCustomer.phoneEditedBy || 'provider'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="font-bold text-slate-800 text-sm font-mono">
                        {selectedCustomer.editedPhone || selectedCustomer.phone}
                      </span>
                      {isCustomerPhoneEdited(selectedCustomer) && (
                        <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Current
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Before Editing Number (Shown separately when edited) */}
                  {isCustomerPhoneEdited(selectedCustomer) && (
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-slate-400 block font-medium">
                          Before Editing Number
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Original
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="font-bold text-slate-700 text-sm line-through decoration-slate-400 font-mono">
                          {selectedCustomer.originalPhone}
                        </span>
                        {selectedCustomer.phoneEditedAt && (
                          <span className="text-[10px] text-slate-400">
                            (Edited {selectedCustomer.phoneEditedAt})
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Email */}
                  <div>
                    <span className="text-slate-400 block font-medium">Email</span>
                    <span className="font-bold text-slate-800 truncate block">
                      {selectedCustomer.email}
                    </span>
                  </div>

                  {/* Joined On */}
                  <div>
                    <span className="text-slate-400 block font-medium">Joined On</span>
                    <span className="font-bold text-slate-800">
                      {selectedCustomer.joinedOn}
                    </span>
                  </div>

                  {/* Total Enquiries */}
                  <div>
                    <span className="text-slate-400 block font-medium">Total Enquiries</span>
                    <span className="font-bold text-[#00A389] text-sm">
                      {selectedCustomer.enquiriesCount}
                    </span>
                  </div>

                  {/* Last Enquiry */}
                  <div>
                    <span className="text-slate-400 block font-medium">Last Enquiry</span>
                    <span className="font-bold text-slate-800">
                      {selectedCustomer.lastEnquiry}
                    </span>
                  </div>
                </div>
              </div>

              {/* Enquiry History Table */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs">
                <h3 className="text-sm font-black text-slate-800 tracking-tight mb-4">
                  Enquiry History
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[450px]">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-400 text-[11px] font-bold uppercase">
                        <th className="py-2.5">Date & Time</th>
                        <th className="py-2.5">Gym</th>
                        <th className="py-2.5">Provider</th>
                        <th className="py-2.5 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {selectedCustomer.enquiryHistory.map((enq) => (
                        <tr key={enq.id} className="hover:bg-slate-50">
                          <td className="py-3 text-slate-600 whitespace-nowrap">
                            {enq.dateTime}
                          </td>
                          <td className="py-3 font-bold text-slate-800">
                            {enq.gymName}
                          </td>
                          <td className="py-3 text-slate-600">
                            {enq.providerName}
                          </td>
                          <td className="py-3 text-right">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                enq.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {enq.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center text-slate-400 text-xs">
              Select a customer to inspect details
            </div>
          )}
        </div>
      </div>

      {/* Edit Customer Phone Modal (Split View) */}
      {isEditPhoneModalOpen && selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 tracking-tight">
                  Edit Mobile Number
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update customer mobile number while retaining before-editing number
                </p>
              </div>
              <button
                onClick={() => setIsEditPhoneModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <div>
                <span className="text-slate-400 block font-medium mb-1">
                  Customer Name
                </span>
                <span className="font-bold text-slate-800 text-sm block">
                  {selectedCustomer.name}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block font-medium mb-1">
                  Before Editing (Original) Number
                </span>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-slate-700 flex items-center space-x-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>
                    {selectedCustomer.originalPhone || selectedCustomer.phone}
                  </span>
                </div>
              </div>

              <div>
                <label className="text-slate-700 block font-bold mb-1">
                  New Mobile Number *
                </label>
                <input
                  type="text"
                  value={newPhoneInput}
                  onChange={(e) => setNewPhoneInput(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-slate-700 block font-bold mb-1">
                  Edited By
                </label>
                <select
                  value={editedByInput}
                  onChange={(e) => setEditedByInput(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A389]"
                >
                  <option value="provider">Provider</option>
                  <option value="customer">Customer</option>
                  <option value="admin">Admin</option>
                </select>
                <p className="text-[10px] text-slate-400 mt-1">
                  This will appear as &quot;Mobile no. Edited by {editedByInput}&quot;.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end space-x-2">
              <button
                onClick={() => setIsEditPhoneModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePhone}
                className="px-5 py-2 rounded-xl bg-[#00A389] hover:bg-[#008f77] text-white text-xs font-bold shadow-xs cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Save Number</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
