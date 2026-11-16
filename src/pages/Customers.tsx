import { useState, useEffect } from 'react';
import { Search, Download, ArrowLeft, User, History, Phone, Edit2, Check, X } from 'lucide-react';
import type { CustomerItem } from '../types';
import { adminApi } from '../api/adminApi';

export default function Customers() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('All');
  const [mobileTab, setMobileTab] = useState<'list' | 'details'>('list');

  // Edit Phone Modal state
  const [isEditPhoneModalOpen, setIsEditPhoneModalOpen] = useState(false);
  const [newPhoneInput, setNewPhoneInput] = useState('');
  const [editedByInput, setEditedByInput] = useState<string>('provider');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    adminApi.getCustomers().then((res) => {
      const list = Array.isArray(res) ? res : (res as any)?.customers || [];
      setCustomers(list);
      if (list.length > 0) {
        setSelectedCustomer(list[0]!);
      }
    });
  }, []);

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
    // On mobile, auto-navigate to details view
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

  return (
    <div className="space-y-5">
      {/* Title & Spec Tag */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            SA-007 Customers
          </div>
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
            <span className="text-[10px] text-slate-400 font-medium">Tap to view</span>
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
                        <div className="text-xs font-bold text-slate-900 truncate">{cust.name}</div>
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
                  <h3 className="text-sm font-black text-slate-800 tracking-tight">
                    Customer Details
                  </h3>
                  <button
                    onClick={() => {
                      setNewPhoneInput(selectedCustomer.editedPhone || selectedCustomer.phone);
                      setEditedByInput(selectedCustomer.phoneEditedBy || 'provider');
                      setIsEditPhoneModalOpen(true);
                    }}
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer shadow-2xs"
                    title="Edit Customer Phone Number"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-[#00A389]" />
                    <span>Edit Phone</span>
                  </button>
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
                      <span className="text-slate-400 block font-medium">Mobile Number</span>
                      {isCustomerPhoneEdited(selectedCustomer) && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#00A389]/10 text-[#00A389] border border-[#00A389]/30">
                          Mobile no. Edited by {selectedCustomer.phoneEditedBy || 'provider'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2 mt-0.5">
                      <span className="font-bold text-slate-800 text-sm">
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
                        <span className="text-slate-400 block font-medium">Before Editing Number</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          Original
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="font-bold text-slate-700 text-sm line-through decoration-slate-400">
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
                    <span className="font-bold text-slate-800">{selectedCustomer.joinedOn}</span>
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
                          <td className="py-3 text-slate-600 whitespace-nowrap">{enq.dateTime}</td>
                          <td className="py-3 font-bold text-slate-800">{enq.gymName}</td>
                          <td className="py-3 text-slate-600">{enq.providerName}</td>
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

      {/* Edit Customer Phone Modal */}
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
                <span className="text-slate-400 block font-medium mb-1">Customer Name</span>
                <span className="font-bold text-slate-800 text-sm block">
                  {selectedCustomer.name}
                </span>
              </div>

              <div>
                <span className="text-slate-400 block font-medium mb-1">Before Editing (Original) Number</span>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-mono font-bold text-slate-700 flex items-center space-x-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>{selectedCustomer.originalPhone || selectedCustomer.phone}</span>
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
